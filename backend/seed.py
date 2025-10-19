import os
import json
import psycopg2
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()

# --- Database Connection Details ---
db_host = os.getenv("DB_HOST")
db_name = os.getenv("DB_NAME")
db_user = os.getenv("DB_USER")
db_password = os.getenv("DB_PASSWORD")

# --- Main Seeding Logic ---
def seed_database():
    """
    Connects to the database, reads recipe data from a JSON file,
    intelligently finds the list of recipes (even if nested in a dictionary),
    cleans the data, skips any malformed records, and inserts the valid
    data into the 'recipes' table.
    """
    conn = None
    try:
        # Establish a connection to the PostgreSQL database
        print("Connecting to the database...")
        conn = psycopg2.connect(
            host=db_host,
            dbname=db_name,
            user=db_user,
            password=db_password
        )
        cur = conn.cursor()
        print("Connection successful.")

        # Apply the schema to create the table.
        # This drops the table if it exists, ensuring a clean slate.
        print("Applying database schema...")
        with open('schema.sql', 'r') as f:
            cur.execute(f.read())
        print("Schema applied.")

        # Open and load the JSON file, specifying UTF-8 encoding for safety
        print("Reading recipes.json...")
        with open('recipes.json', 'r', encoding='utf-8') as f:
            data_from_file = json.load(f)
        
        # --- Intelligent logic to find the actual list of recipes ---
        actual_recipes_list = []
        if isinstance(data_from_file, dict):
            print("JSON file is a dictionary of recipes. Extracting values...")
            actual_recipes_list = list(data_from_file.values())
        elif isinstance(data_from_file, list):
            print("JSON file is a direct list of recipes.")
            actual_recipes_list = data_from_file
        else:
            raise ValueError(f"The loaded JSON is not a list or a dictionary, but a {type(data_from_file)}.")

        print(f"Found {len(actual_recipes_list)} recipes to process.")

        successful_inserts = 0
        # Use enumerate to get the index for clear error reporting
        for i, recipe in enumerate(actual_recipes_list):
            try:
                # Validation 1: Ensure the record is a dictionary
                if not isinstance(recipe, dict):
                    print(f"--> Skipping record at index {i}: Not a dictionary. Content: {str(recipe)[:100]}")
                    continue
                
                # Validation 2: Ensure the mandatory 'title' field exists and is not empty
                if not recipe.get('title'):
                    print(f"--> Skipping record at index {i}: It is missing a 'title'.")
                    continue

                # --- Data Cleaning ---
                # Handle potential 'NaN' string values for numeric fields
                for key in ['rating', 'prep_time', 'cook_time', 'total_time']:
                    if recipe.get(key) == 'NaN':
                        recipe[key] = None
                
                # Convert the nutrients dictionary to a JSON string for the JSONB column
                nutrients_json = json.dumps(recipe.get('nutrients'))

                # --- SQL Insertion ---
                insert_query = """
                    INSERT INTO recipes (cuisine, title, rating, prep_time, cook_time, total_time, description, nutrients, serves)
                    VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s);
                """
                
                recipe_values = (
                    recipe.get('cuisine'),
                    recipe.get('title'),
                    recipe.get('rating'),
                    recipe.get('prep_time'),
                    recipe.get('cook_time'),
                    recipe.get('total_time'),
                    recipe.get('description'),
                    nutrients_json,
                    recipe.get('serves')
                )
                
                cur.execute(insert_query, recipe_values)
                successful_inserts += 1

            except Exception as e:
                print(f"--> An unexpected error occurred at record index {i}: {e}. Content: {str(recipe)[:100]}")

        # Commit the transaction to make all the successful inserts permanent
        conn.commit()
        
        print("\n---------------------------------")
        print("         Process Complete        ")
        print("---------------------------------")
        print(f"Successfully inserted {successful_inserts} recipes.")
        
        skipped_count = len(actual_recipes_list) - successful_inserts
        if skipped_count > 0:
            print(f"Skipped {skipped_count} records due to errors.")

    except json.JSONDecodeError as e:
        print(f"A critical error occurred: The file 'recipes.json' is not a valid JSON file. Error: {e}")
    except Exception as error:
        print(f"A critical error occurred: {error}")
        if conn:
            conn.rollback() # Roll back the transaction on any critical error
    finally:
        # Ensure the database connection is always closed
        if conn:
            cur.close()
            conn.close()
            print("Database connection closed.")

# --- Run the script ---
if __name__ == "__main__":
    seed_database()