import base64
import html
import os
import re
import smtplib
import uuid
from email.message import EmailMessage
from pathlib import Path
from typing import List, Optional

from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy import func
from sqlalchemy.orm import Session
from pydantic import BaseModel
from db import engine, SessionLocal
import models
from supabase_storage import (
    get_supabase_config,
    upload_to_supabase,
    delete_from_supabase,
    load_env_file,
)

models.Base.metadata.create_all(bind=engine)

UPLOAD_DIR = Path(__file__).resolve().parent / "upload"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

ALLOWED_IMAGE_EXTENSIONS = {
    "image/jpeg": ".jpg",
    "image/jpg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
    "image/gif": ".gif",
}

EXT_TO_CONTENT_TYPE = {
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp",
    ".gif": "image/gif",
}

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=['http://localhost:5173', 'http://127.0.0.1:5173'],
    allow_credentials=True,
    allow_methods=['*'],
    allow_headers=['*'],
)

app.mount("/uploads", StaticFiles(directory=str(UPLOAD_DIR)), name="uploads")


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


class TypeCreate(BaseModel):
    typeName: str


class ExtraImageItem(BaseModel):
    imageBase64: str
    imageName: Optional[str] = ""


class DesignCreate(BaseModel):
    name: str
    price: int
    type: str
    banner: Optional[str] = "None"
    description: Optional[str] = ""
    imageBase64: str
    imageName: Optional[str] = ""
    extraImages: List[ExtraImageItem] = []


class DesignImagesAdd(BaseModel):
    images: List[ExtraImageItem]


class DesignUpdate(BaseModel):
    name: str
    price: int
    type: str
    banner: Optional[str] = "None"
    description: Optional[str] = ""


class ArrivalCreate(BaseModel):
    imageBase64: str
    imageName: Optional[str] = ""


class ContactEmailPayload(BaseModel):
    name: str
    email: str
    subject: str
    message: str


class SubscriberCreate(BaseModel):
    name: str
    email: str


class ReviewCreate(BaseModel):
    email: str
    rating: int
    comment: str
    role: Optional[str] = "Verified Client"
    name: Optional[str] = ""


def serialize_subscriber(sub: models.Subscriber) -> dict:
    return {
        "id": sub.id,
        "name": sub.name,
        "email": sub.email,
        "subscribed_at": sub.subscribed_at.isoformat() if sub.subscribed_at else "",
    }


def serialize_review(rev: models.Review) -> dict:
    sub_name = rev.fk_subscriber.name if rev.fk_subscriber else "Client"
    sub_email = rev.fk_subscriber.email if rev.fk_subscriber else ""
    return {
        "id": rev.id,
        "s_id": rev.s_id,
        "name": sub_name,
        "email": sub_email,
        "initial": (sub_name.strip()[:1] or "L").upper(),
        "role": rev.role or "Verified Client",
        "rating": rev.rating,
        "text": rev.comment,
        "created_at": rev.created_at.isoformat() if rev.created_at else "",
    }


def serialize_design(design: models.Design) -> dict:
    return {
        "id": design.id,
        "name": design.name,
        "price": design.price,
        "type": design.fk_category.type if design.fk_category else "",
        "c_id": design.c_id,
        "banner": design.fk_banner.banner_name if design.fk_banner else "None",
        "b_id": design.b_id,
        "image": design.image,
        "images": [{"id": img.id, "image": img.image} for img in (design.fk_images or [])],
        "description": design.description or "",
    }


def resolve_banner_id(banner_name: Optional[str], db: Session) -> Optional[int]:
    if not banner_name or banner_name.strip().lower() == "none":
        return None
    clean_name = banner_name.strip()
    existing = db.query(models.Banner).filter(models.Banner.banner_name == clean_name).first()
    if existing:
        return existing.id
    new_banner = models.Banner(banner_name=clean_name)
    db.add(new_banner)
    db.flush()
    return new_banner.id


def save_base64_image(image_base64: str, image_name: str = "", folder: str = "designs") -> str:
    ext = ".png"
    content_type = "image/png"
    raw_b64 = image_base64.strip()

    if raw_b64.startswith("data:") and "," in raw_b64:
        header, raw_b64 = raw_b64.split(",", 1)
        mime = header.split(";")[0].replace("data:", "").lower()
        if mime in ALLOWED_IMAGE_EXTENSIONS:
            ext = ALLOWED_IMAGE_EXTENSIONS[mime]
            content_type = "image/jpeg" if mime == "image/jpg" else mime
    elif image_name:
        suffix = Path(image_name).suffix.lower()
        if suffix in EXT_TO_CONTENT_TYPE:
            ext = suffix
            content_type = EXT_TO_CONTENT_TYPE[suffix]

    try:
        image_bytes = base64.b64decode(raw_b64)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid image data!")

    filename = f"{uuid.uuid4().hex}{ext}"

    if get_supabase_config()["enabled"]:
        return upload_to_supabase(
            image_bytes=image_bytes,
            content_type=content_type,
            folder=folder,
            filename=filename,
        )

    file_path = UPLOAD_DIR / filename
    file_path.write_bytes(image_bytes)
    return f"/uploads/{filename}"


def remove_uploaded_file(image_path: Optional[str]) -> None:
    if not image_path:
        return
    if image_path.startswith("http://") or image_path.startswith("https://"):
        delete_from_supabase(image_path)
        return
    if not image_path.startswith("/uploads/"):
        return
    filename = Path(image_path).name
    target = UPLOAD_DIR / filename
    if target.is_file():
        try:
            target.unlink()
        except OSError:
            pass


# ==================== Dashboard Stats ==================
@app.get("/api/dashboard-stats")
def getDashboardStats(db: Session = Depends(get_db)):
    total_designs = db.query(models.Design).count()
    last_design_id = db.query(func.max(models.Design.id)).scalar() or 0
    total_categories = db.query(models.Category).count()
    total_banners = db.query(models.Banner).count()
    total_arrivals = db.query(models.Arrival).count()

    return {
        "totalDesigns": total_designs,
        "lastDesignId": last_design_id,
        "totalCollections": total_arrivals,
        "totalCategories": total_categories,
        "totalBanners": total_banners,
        "totalArrivals": total_arrivals,
    }


# ==================== Get all category =================
@app.get("/api/getAll-category")
def getAllCategory(db: Session = Depends(get_db)):
    categories = db.query(models.Category).all()
    return [{"id": c.id, "type": c.type} for c in categories]


# ===================== Add Category type ================
@app.post("/api/add-category")
def addCategory(category: TypeCreate, db: Session = Depends(get_db)):
    name = category.typeName.strip()
    if not name:
        raise HTTPException(status_code=400, detail="Category name cannot be empty!")

    new_category = models.Category(type=name)
    db.add(new_category)
    db.commit()
    db.refresh(new_category)

    return {
        "success": True,
        "message": "Category added successfully!",
        "category": {"id": new_category.id, "type": new_category.type},
    }


# =================== Remove category type ==================
@app.delete("/api/remove-category/{type_id}")
def removeCategory(type_id: int, db: Session = Depends(get_db)):
    category = db.query(models.Category).filter(models.Category.id == type_id).first()

    if not category:
        raise HTTPException(status_code=404, detail="Category not found!")

    db.query(models.Design).filter(models.Design.c_id == type_id).update({models.Design.c_id: None})
    db.delete(category)
    db.commit()

    return {
        "success": True,
        "message": "Category removed successfully!",
        "deleted_id": type_id,
    }


# ======================== Add Banner =======================
@app.post("/api/add-banner")
def addBanner(banner: TypeCreate, db: Session = Depends(get_db)):
    name = banner.typeName.strip()
    if not name:
        raise HTTPException(status_code=400, detail="Banner name cannot be empty!")

    new_banner = models.Banner(banner_name=name)
    db.add(new_banner)
    db.commit()
    db.refresh(new_banner)

    return {
        "success": True,
        "message": "Banner added successfully!",
        "banner": {"id": new_banner.id, "banner_name": new_banner.banner_name},
    }


# ==================== Get all designs ======================
@app.get("/api/getAll-design")
def getAllDesign(db: Session = Depends(get_db)):
    designs = db.query(models.Design).order_by(models.Design.id.desc()).all()
    return [serialize_design(d) for d in designs]


# ====================== Add Design =========================
@app.post("/api/add-design")
def addDesign(design: DesignCreate, db: Session = Depends(get_db)):
    name = design.name.strip()
    if not name:
        raise HTTPException(status_code=400, detail="Design name cannot be empty!")
    if design.price <= 0:
        raise HTTPException(status_code=400, detail="Price must be greater than 0!")

    category = db.query(models.Category).filter(models.Category.type == design.type.strip()).first()
    if not category:
        raise HTTPException(status_code=400, detail="Selected category not found!")

    banner_id = resolve_banner_id(design.banner, db)
    image_url = save_base64_image(design.imageBase64, design.imageName or "", folder="designs")

    extra_urls = []
    try:
        for extra in design.extraImages:
            if extra.imageBase64 and extra.imageBase64.strip():
                url = save_base64_image(extra.imageBase64, extra.imageName or "", folder="designs")
                extra_urls.append(url)
    except Exception:
        remove_uploaded_file(image_url)
        for u in extra_urls:
            remove_uploaded_file(u)
        raise

    new_design = models.Design(
        c_id=category.id,
        b_id=banner_id,
        name=name,
        price=design.price,
        image=image_url,
        description=(design.description or "").strip()[:1000],
    )
    db.add(new_design)
    db.flush()

    for url in extra_urls:
        db.add(models.DesignImage(d_id=new_design.id, image=url))

    db.commit()
    db.refresh(new_design)

    return {
        "success": True,
        "message": "Design added successfully!",
        "design": serialize_design(new_design),
    }


# ================ Add Gallery Images to Design =============
@app.post("/api/add-design-images/{design_id}")
def addDesignImages(design_id: int, payload: DesignImagesAdd, db: Session = Depends(get_db)):
    design = db.query(models.Design).filter(models.Design.id == design_id).first()
    if not design:
        raise HTTPException(status_code=404, detail="Design not found!")
    if not payload.images:
        raise HTTPException(status_code=400, detail="Please select at least one image!")

    uploaded_urls = []
    try:
        for item in payload.images:
            if item.imageBase64 and item.imageBase64.strip():
                url = save_base64_image(item.imageBase64, item.imageName or "", folder="designs")
                uploaded_urls.append(url)
    except Exception:
        for u in uploaded_urls:
            remove_uploaded_file(u)
        raise

    for url in uploaded_urls:
        db.add(models.DesignImage(d_id=design.id, image=url))

    db.commit()
    db.refresh(design)

    return {
        "success": True,
        "message": f"{len(uploaded_urls)} image(s) added successfully!",
        "design": serialize_design(design),
    }


# =============== Remove Single Gallery Image ===============
@app.delete("/api/remove-design-image/{image_id}")
def removeDesignImage(image_id: int, db: Session = Depends(get_db)):
    img_row = db.query(models.DesignImage).filter(models.DesignImage.id == image_id).first()
    if not img_row:
        raise HTTPException(status_code=404, detail="Image not found!")

    design_id = img_row.d_id
    image_path = img_row.image
    db.delete(img_row)
    db.commit()
    remove_uploaded_file(image_path)

    design = db.query(models.Design).filter(models.Design.id == design_id).first()
    return {
        "success": True,
        "message": "Image removed successfully!",
        "deleted_image_id": image_id,
        "design": serialize_design(design) if design else None,
    }


# ===================== Update Design =======================
@app.put("/api/update-design/{design_id}")
def updateDesign(design_id: int, payload: DesignUpdate, db: Session = Depends(get_db)):
    design = db.query(models.Design).filter(models.Design.id == design_id).first()
    if not design:
        raise HTTPException(status_code=404, detail="Design not found!")

    name = payload.name.strip()
    if not name:
        raise HTTPException(status_code=400, detail="Design name cannot be empty!")
    if payload.price <= 0:
        raise HTTPException(status_code=400, detail="Price must be greater than 0!")

    category = db.query(models.Category).filter(models.Category.type == payload.type.strip()).first()
    if not category:
        raise HTTPException(status_code=400, detail="Selected category not found!")

    design.name = name
    design.price = payload.price
    design.c_id = category.id
    design.b_id = resolve_banner_id(payload.banner, db)
    design.description = (payload.description or "").strip()[:1000]

    db.commit()
    db.refresh(design)

    return {
        "success": True,
        "message": "Design updated successfully!",
        "design": serialize_design(design),
    }


# ===================== Remove Design =======================
@app.delete("/api/remove-design/{design_id}")
def removeDesign(design_id: int, db: Session = Depends(get_db)):
    design = db.query(models.Design).filter(models.Design.id == design_id).first()
    if not design:
        raise HTTPException(status_code=404, detail="Design not found!")

    image_paths = [design.image] + [img.image for img in (design.fk_images or [])]
    db.delete(design)
    db.commit()

    for path in image_paths:
        remove_uploaded_file(path)

    return {
        "success": True,
        "message": "Design and all associated images removed successfully!",
        "deleted_id": design_id,
    }


# ==================== Get New Arrival ======================
@app.get("/api/get-arrival")
def getArrival(db: Session = Depends(get_db)):
    arrival = db.query(models.Arrival).order_by(models.Arrival.id.desc()).first()
    if not arrival or not arrival.image:
        return {"exists": False, "id": None, "image": None}
    return {"exists": True, "id": arrival.id, "image": arrival.image}


# ============== Add / Replace New Arrival ==================
@app.post("/api/add-arrival")
def addArrival(payload: ArrivalCreate, db: Session = Depends(get_db)):
    if not payload.imageBase64 or not payload.imageBase64.strip():
        raise HTTPException(status_code=400, detail="Arrival image is required!")

    new_image_url = save_base64_image(payload.imageBase64, payload.imageName or "", folder="arrivals")
    existing_rows = db.query(models.Arrival).order_by(models.Arrival.id.asc()).all()
    old_image_paths = [row.image for row in existing_rows if row.image]

    if existing_rows:
        primary = existing_rows[0]
        primary.image = new_image_url
        for extra in existing_rows[1:]:
            db.delete(extra)
        arrival_row = primary
    else:
        arrival_row = models.Arrival(image=new_image_url)
        db.add(arrival_row)

    db.commit()
    db.refresh(arrival_row)

    for old_path in old_image_paths:
        if old_path != new_image_url:
            remove_uploaded_file(old_path)

    return {
        "success": True,
        "message": "New arrival image updated successfully!",
        "arrival": {"id": arrival_row.id, "image": arrival_row.image},
    }


# ==================== Remove New Arrival ===================
@app.delete("/api/remove-arrival")
def removeArrival(db: Session = Depends(get_db)):
    existing_rows = db.query(models.Arrival).all()
    old_image_paths = [row.image for row in existing_rows if row.image]

    for row in existing_rows:
        db.delete(row)
    db.commit()

    for old_path in old_image_paths:
        remove_uploaded_file(old_path)

    return {
        "success": True,
        "message": "Arrival image removed and reset to default!",
    }


# ==================== Send Contact Email ===================
@app.post("/api/send-email")
def sendContactEmail(payload: ContactEmailPayload):
    sender_name = payload.name.strip()
    sender_email = payload.email.strip()
    subject = payload.subject.strip() or "Inquiry - LAKME Luxury Fashion"
    message_text = payload.message.strip()

    if not sender_name or not sender_email or not message_text:
        raise HTTPException(status_code=400, detail="Please fill in your name, email, and message.")

    env_vals = load_env_file()
    smtp_email = os.getenv("SMTP_EMAIL") or env_vals.get("SMTP_EMAIL", "")
    smtp_password = os.getenv("SMTP_APP_PASSWORD") or env_vals.get("SMTP_APP_PASSWORD", "")
    receiver_email = os.getenv("STORE_EMAIL") or env_vals.get("STORE_EMAIL", "Lakmewear@gmail.com")

    if not smtp_email or not smtp_password:
        return {
            "success": True,
            "delivered": False,
            "mode": "client_handoff",
            "message": "SMTP not configured; handoff to Gmail/Mail client.",
        }

    msg = EmailMessage()
    msg["Subject"] = f"[LAKME Inquiry] {subject}"
    msg["From"] = f"LAKME Storefront <{smtp_email}>"
    msg["To"] = receiver_email
    msg["Reply-To"] = sender_email

    plain_body = (
        f"New inquiry from LAKME Luxury Fashion website\n\n"
        f"Name: {sender_name}\n"
        f"Email: {sender_email}\n"
        f"Subject: {subject}\n\n"
        f"Message:\n{message_text}\n"
    )
    msg.set_content(plain_body)

    safe_name = html.escape(sender_name)
    safe_email = html.escape(sender_email)
    safe_subject = html.escape(subject)
    safe_message = html.escape(message_text).replace("\n", "<br/>")

    html_body = f"""
    <div style="background:#faf8f5;padding:32px 16px;font-family:Georgia,serif;color:#1a1a1a;">
      <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e8e2d9;border-top:3px solid #c9a84c;padding:32px;">
        <p style="font-family:Arial,sans-serif;font-size:11px;letter-spacing:3px;text-transform:uppercase;color:#a07830;margin:0 0 8px;">LAKME Luxury Fashion</p>
        <h2 style="font-weight:400;font-size:26px;margin:0 0 20px;color:#1a1a1a;">{safe_subject}</h2>
        <p style="font-family:Arial,sans-serif;font-size:13px;color:#3d3d3d;margin:0 0 6px;"><strong>From:</strong> {safe_name} ({safe_email})</p>
        <hr style="border:none;border-top:1px solid #e8e2d9;margin:18px 0;"/>
        <p style="font-family:Arial,sans-serif;font-size:14px;line-height:1.7;color:#1a1a1a;margin:0;">{safe_message}</p>
      </div>
    </div>
    """
    msg.add_alternative(html_body, subtype="html")

    try:
        with smtplib.SMTP_SSL("smtp.gmail.com", 465, timeout=15) as server:
            server.login(smtp_email, smtp_password)
            server.send_message(msg)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Failed to send email: {exc}")

    return {
        "success": True,
        "delivered": True,
        "mode": "smtp",
        "message": "Your message has been sent to LAKME Luxury Fashion!",
    }


# ================= Newsletter Subscribers ==================
@app.get("/api/getAll-subscribers")
def getAllSubscribers(db: Session = Depends(get_db)):
    subscribers = db.query(models.Subscriber).order_by(models.Subscriber.id.desc()).all()
    return [serialize_subscriber(s) for s in subscribers]


@app.post("/api/subscribe")
def subscribeNewsletter(payload: SubscriberCreate, db: Session = Depends(get_db)):
    name = payload.name.strip()
    email = payload.email.strip().lower()

    if not name:
        raise HTTPException(status_code=400, detail="Please enter your name.")
    if not re.match(r"^[^\s@]+@[^\s@]+\.[^\s@]+$", email):
        raise HTTPException(status_code=400, detail="Please enter a valid email address.")

    existing = db.query(models.Subscriber).filter(models.Subscriber.email == email).first()
    if existing:
        raise HTTPException(status_code=409, detail="This email is already subscribed!")

    new_sub = models.Subscriber(name=name[:150], email=email[:255])
    db.add(new_sub)
    db.commit()
    db.refresh(new_sub)

    return {
        "success": True,
        "message": "Thank you for subscribing to LAKME.",
        "subscriber": serialize_subscriber(new_sub),
    }


@app.delete("/api/remove-subscriber/{subscriber_id}")
def removeSubscriber(subscriber_id: int, db: Session = Depends(get_db)):
    sub = db.query(models.Subscriber).filter(models.Subscriber.id == subscriber_id).first()
    if not sub:
        raise HTTPException(status_code=404, detail="Subscriber not found!")

    db.delete(sub)
    db.commit()

    return {
        "success": True,
        "message": "Subscriber removed successfully!",
        "deleted_id": subscriber_id,
    }


# ================= Client Reviews (Subscribers Only) =======
@app.get("/api/getAll-reviews")
def getAllReviews(db: Session = Depends(get_db)):
    reviews = db.query(models.Review).order_by(models.Review.id.desc()).all()
    return [serialize_review(r) for r in reviews]


@app.post("/api/add-review")
def addReview(payload: ReviewCreate, db: Session = Depends(get_db)):
    email = payload.email.strip().lower()
    comment = payload.comment.strip()
    role = (payload.role or "").strip() or "Verified Client"
    clean_name = (payload.name or "").strip()

    if not re.match(r"^[^\s@]+@[^\s@]+\.[^\s@]+$", email):
        raise HTTPException(status_code=400, detail="Please enter a valid email address.")

    if payload.rating < 1 or payload.rating > 5:
        raise HTTPException(status_code=400, detail="Please select a star rating between 1 and 5.")

    if not comment:
        raise HTTPException(status_code=400, detail="Please write your review comment.")

    subscriber = db.query(models.Subscriber).filter(models.Subscriber.email == email).first()
    auto_subscribed = False

    if not subscriber:
        if not clean_name:
            raise HTTPException(
                status_code=403,
                detail={
                    "code": "NEEDS_NAME",
                    "message": "This email isn't subscribed yet. Enter your name below to subscribe and publish your review right away!",
                },
            )
        subscriber = models.Subscriber(name=clean_name[:150], email=email[:255])
        db.add(subscriber)
        db.flush()
        auto_subscribed = True

    new_review = models.Review(
        s_id=subscriber.id,
        role=role[:100],
        rating=payload.rating,
        comment=comment[:600],
    )
    db.add(new_review)
    db.commit()
    db.refresh(new_review)

    return {
        "success": True,
        "autoSubscribed": auto_subscribed,
        "message": (
            "Subscribed to LAKME and review published!"
            if auto_subscribed
            else "Thank you for sharing your review with LAKME!"
        ),
        "review": serialize_review(new_review),
    }


@app.delete("/api/remove-review/{review_id}")
def removeReview(review_id: int, db: Session = Depends(get_db)):
    review = db.query(models.Review).filter(models.Review.id == review_id).first()
    if not review:
        raise HTTPException(status_code=404, detail="Review not found!")

    db.delete(review)
    db.commit()

    return {
        "success": True,
        "message": "Review removed successfully!",
        "deleted_id": review_id,
    }
