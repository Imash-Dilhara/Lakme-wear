from fastapi import FastAPI , Depends , HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from pydantic import BaseModel
from db import engin , SessionLocal
import models

models.Base.metadata.create_all(bind=engin)

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=['http://localhost:5173'] ,
    allow_credentials=True ,
    allow_methods=['*'] ,
    allow_headers=['*'] ,
)

def get_db(): 
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

class CategoryCreate(BaseModel) :
    categoryName : str

# ==================== Get all category =================
@app.get("/api/getAll-category")
def getAllCategory(db : Session = Depends(get_db)) :
    categories = db.query(models.Category).all()
    print(categories)
    return categories

# ===================== Add Category type ================
@app.post("/api/add-category")
def addCategory(category: CategoryCreate , db : Session = Depends(get_db)):
    new_category = models.Category(type = category.categoryName)

    db.add(new_category)
    db.commit()
    db.refresh(new_category)

# =================== Remove category type ==================
@app.delete("/api/remove-category/{type_id}")
def removeCategory(type_id:int , db: Session = Depends(get_db)) :
    category = db.query(models.Category).filter(models.Category.id == type_id).first()

    if not category :
        raise HTTPException(status_code=404 , detail="Category not found!")

    db.delete(category)
    db.commit()

    return {
        "success" : True ,
        "message" : "Category remove successfully!" , 
        "deleted_name": type_id
    }