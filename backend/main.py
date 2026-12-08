from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from pydantic import BaseModel
from db import engine, SessionLocal
import models

models.Base.metadata.create_all(bind=engine)

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=['http://localhost:5173', 'http://127.0.0.1:5173'],
    allow_credentials=True,
    allow_methods=['*'],
    allow_headers=['*'],
)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

class TypeCreate(BaseModel):
    typeName: str

# ==================== Dashboard Stats ==================
@app.get("/api/dashboard-stats")
def getDashboardStats(db: Session = Depends(get_db)):
    total_designs = db.query(models.Design).count()
    total_categories = db.query(models.Category).count()
    total_banners = db.query(models.Banner).count()
    total_arrivals = db.query(models.Arrival).count()

    return {
        "totalDesigns": total_designs,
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
