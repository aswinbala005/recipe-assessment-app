# Recipe Collection: A Full-Stack Data Application

![Main View of the Recipe Collection App](_docs/main-view.png)

### Project Overview

This is a complete full-stack web application designed to parse, store, and display a large collection of recipe data. It features a high-performance RESTful API backend built with Python and FastAPI, and a responsive, interactive frontend built with React. The entire system is designed to be robust, scalable, and user-friendly, demonstrating a full range of modern web development practices.

---

### Live Demo & Screenshots

| Main View (Browsing & Pagination) | Search & Filtering in Action | Recipe Detail View |
| :---: | :---: | :---: |
| ![_docs/main-view.png](docmain_view.jpeg) | ![_docs/search-in-action.png](doc_search-in-action.jpeg) | ![_docs/detail-view.png](docsdetailview.jpeg) |

---

### Core Features

*   **Robust Data Ingestion:** A resilient Python script parses and cleans a large, complex JSON file, handling varied data structures and malformed records without crashing.
*   **High-Performance API:** A RESTful API built with FastAPI provides endpoints for browsing, pagination, and advanced multi-filter searching.
*   **Optimized Database:** A PostgreSQL database with a specialized 'pg_trgm' index provides near-instantaneous full-text search results across thousands of records.
*   **Interactive UI:** A polished user interface built with React and Material-UI, featuring:
    *   Real-time search and filtering with debouncing for a smooth user experience.
    *   Server-side pagination for efficient data handling.
    *   A clickable detail drawer for viewing complete recipe information.
    *   A professional, clean, and responsive layout.
----
### Technical Deep Dive & Justifications

This project was built with a focus on production-grade practices and technologies.

#### 1. Architecture

The application follows a classic **three-tier architecture** to ensure a clean separation of concerns:
*   **Data Tier (PostgreSQL):** Manages data storage and retrieval.
*   **Logic Tier (FastAPI Backend):** Handles business logic, data processing, and API endpoints.
*   **Presentation Tier (React Frontend):** Delivers the user interface and manages user interaction.

#### 2. Backend: Python & FastAPI

*   **Why FastAPI?** I chose FastAPI for its high performance, asynchronous capabilities, and automatic data validation via Pydantic. Its automatic generation of interactive Swagger UI documentation (`/docs`) was critical for rapid development and testing of the API endpoints.

#### 3. Database: PostgreSQL

*   **Why PostgreSQL?** PostgreSQL was selected for its robustness and advanced features. The project specifically required storing nutritional information in a `JSONB` format, and PostgreSQL's native `JSONB` support is highly efficient for querying and indexing.
*   **Performance Optimization:** A key challenge was the slow performance of text-based searches on the large dataset. To solve this, I diagnosed the bottleneck (a full table scan) and implemented a **GIN index using the `pg_trgm` extension**. This demonstrates an ability to identify and resolve real-world performance issues, reducing search times from seconds to milliseconds.

#### 4. Data Pipeline: The `seed.py` Script

*   **Why it's special:** The provided JSON file was not clean. My `seed.py` script was engineered to be resilient. It intelligently detects the data structure (handling both lists and dictionaries of objects), validates each record to ensure critical data like the `title` is present, cleans known issues like `"NaN"` values, and safely skips any malformed entries without crashing. This ensures maximum data integrity.

#### 5. Frontend: React & Material-UI

*   **Why these technologies?** React is the industry standard for building component-based UIs. I used the **Vite** build tool for its exceptional development speed. **Material-UI (MUI)** was chosen to build a professional, consistent, and accessible user interface quickly, allowing me to focus on functionality.
*   **User Experience (UX) Enhancements:** To ensure a smooth and responsive feel, I implemented a **500ms debounce** on all search filters. This prevents the application from sending an API request on every single keystroke, instead waiting for the user to pause typing. This is a critical optimization for any real-world search interface.

---

### How to Run This Project

*(Instructions for the recruiter to set up and run your project)*

#### Prerequisites

- Python 3.8+
- Node.js 18+
- PostgreSQL Server
- The `recipes.json` data file (provided separately).

#### 1. Initial Setup

1.  Unzip the project folder.
2.  Place the large `recipes.json` file inside the `backend` folder.

#### 2. Backend Setup

1.  Navigate to the `backend` directory: `cd backend`
2.  Create and activate a Python virtual environment.
3.  Install dependencies: `pip install -r requirements.txt`
4.  **Configure Environment:** Rename the `.env.example` file to `.env` and add your PostgreSQL password.
5.  **Set up the Database:** Connect to PostgreSQL and run: `CREATE EXTENSION IF NOT EXISTS pg_trgm;`
6.  **Seed the Database:** Run the command: `python seed.py`

#### 3. Frontend Setup

1.  Navigate to the `frontend` directory: `cd frontend`
2.  Install dependencies: `npm install`

#### 4. Running the Application

1.  **Run the Backend Server** (from the `backend` folder): `uvicorn main:app`
2.  **Run the Frontend Server** (from the `frontend` folder): `npm run dev`

The application will be available at `http://localhost:5173`.

---