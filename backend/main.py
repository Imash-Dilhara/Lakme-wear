import base64
import uuid
from pathlib import Path
from typing import Optional

from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy import func
from sqlalchemy.orm import Session
from pydantic import BaseModel
from db import engine, SessionLocal
import models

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


class DesignCreate(BaseModel):
    name: str
    price: int
    type: str
    banner: Optional[str] = "None"
    description: Optional[str] = ""
    imageBase64: str
    imageName: Optional[str] = ""


class DesignUpdate(BaseModel):
    name: str
    price: int
    type: str
    banner: Optional[str] = "None"
    description: Optional[str] = ""


class ArrivalCreate(BaseModel):
    imageBase64: str
    imageName: Optional[str] = ""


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


def save_base64_image(image_base64: str, image_name: str = "") -> str:
    ext = ".png"
    raw_b64 = image_base64.strip()

    if raw_b64.startswith("data:") and "," in raw_b64:
        header, raw_b64 = raw_b64.split(",", 1)
        mime = header.split(";")[0].replace("data:", "").lower()
        ext = ALLOWED_IMAGE_EXTENSIONS.get(mime, ext)
    elif image_name:
        suffix = Path(image_name).suffix.lower()
        if suffix in {".jpg", ".jpeg", ".png", ".webp", ".gif"}:
            ext = suffix

    try:
        image_bytes = base64.b64decode(raw_b64)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid image data!")

    filename = f"{uuid.uuid4().hex}{ext}"
    file_path = UPLOAD_DIR / filename
    file_path.write_bytes(image_bytes)
    return f"/uploads/{filename}"


def remove_uploaded_file(image_path: Optional[str]) -> None:
    if not image_path or not image_path.startswith("/uploads/"):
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
    image_url = save_base64_image(design.imageBase64, design.imageName or "")

    new_design = models.Design(
        c_id=category.id,
        b_id=banner_id,
        name=name,
        price=design.price,
        image=image_url,
        description=(design.description or "").strip()[:1000],
    )
    db.add(new_design)
    db.commit()
    db.refresh(new_design)

    return {
        "success": True,
        "message": "Design added successfully!",
        "design": serialize_design(new_design),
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

    image_path = design.image
    db.delete(design)
    db.commit()
    remove_uploaded_file(image_path)

    return {
        "success": True,
        "message": "Design removed successfully!",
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

    new_image_url = save_base64_image(payload.imageBase64, payload.imageName or "")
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
