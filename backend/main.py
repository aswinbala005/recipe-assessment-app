import os
from dotenv import load_dotenv
from typing import Optional
from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker, Session

load_dotenv()

# --- Database Setup ---
DB_HOST = os.getenv("DB_HOST")
DB_NAME = os.getenv("DB_NAME")
DB_USER = os.getenv("DB_USER")
DB_PASSWORD = os.getenv("DB_PASSWORD")
DATABASE_URL = f"postgresql://{DB_USER}:{DB_PASSWORD}@{DB_HOST}/{DB_NAME}"
engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# --- FastAPI App Initialization ---
app = FastAPI(
    title="Recipe API",
    description="An API for collecting, searching, and managing recipes.",
    version="1.0.0",
)

# --- CORS Middleware Setup ---
origins = ["http://localhost:5173"]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- Dependency for Database Session ---
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# --- API Endpoint 1: Get All Recipes ---
@app.get("/api/recipes")
def get_all_recipes(page: int = 1, limit: int = 10, db: Session = Depends(get_db)):
    if page < 1 or limit < 1:
        raise HTTPException(status_code=400, detail="Page and limit must be positive integers.")
    offset = (page - 1) * limit
    total_recipes = db.execute(text("SELECT COUNT(*) FROM recipes;")).scalar()
    recipes_query = text("SELECT * FROM recipes ORDER BY rating DESC NULLS LAST LIMIT :limit OFFSET :offset")
    result = db.execute(recipes_query, {"limit": limit, "offset": offset})
    recipes = [dict(row._mapping) for row in result]
    return {"page": page, "limit": limit, "total": total_recipes, "data": recipes}

# --- API Endpoint 2: Search Recipes (IMPROVED) ---
@app.get("/api/recipes/search")
def search_recipes(
    db: Session = Depends(get_db),
    title: Optional[str] = None,
    cuisine: Optional[str] = None,
    rating: Optional[str] = None,
    total_time: Optional[str] = None,
    calories: Optional[str] = None
):
    base_query = "SELECT * FROM recipes WHERE 1=1"
    filters = []
    params = {}

    if title:
        filters.append("title ILIKE :title")
        params["title"] = f"%{title}%"

    if cuisine:
        filters.append("cuisine ILIKE :cuisine")
        params["cuisine"] = f"%{cuisine}%"

    # NEW: More robust helper function for parsing numeric filters
    def parse_numeric_filter(field_name: str, value: str):
        operators = [">=", "<=", ">", "<", "="]
        op_found = None
        numeric_str = value

        for op in operators:
            if value.startswith(op):
                op_found = op
                numeric_str = value[len(op):].strip()
                break
        
        # If no operator was found, default to equality
        if op_found is None:
            op_found = "="

        try:
            numeric_value = float(numeric_str)
            return op_found, numeric_value
        except (ValueError, TypeError):
            raise HTTPException(
                status_code=400, 
                detail=f"Invalid numeric value for filter '{field_name}': '{numeric_str}'"
            )

    if rating:
        op, val = parse_numeric_filter("rating", rating)
        filters.append(f"rating {op} :rating")
        params["rating"] = val

    if total_time:
        op, val = parse_numeric_filter("total_time", total_time)
        filters.append(f"total_time {op} :total_time")
        params["total_time"] = val

    if calories:
        op, val = parse_numeric_filter("calories", calories)
        filters.append(f"(regexp_replace(nutrients->>'calories', '[^0-9.]', '', 'g'))::numeric {op} :calories")
        params["calories"] = val

    if filters:
        base_query += " AND " + " AND ".join(filters)

    result = db.execute(text(base_query), params)
    recipes = [dict(row._mapping) for row in result]
    return {"data": recipes}