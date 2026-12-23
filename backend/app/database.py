
import os
from pathlib import Path
from dotenv import load_dotenv
from pymongo import MongoClient

# Locate backend/.env explicitly
ENV_FILE = Path(__file__).resolve().parent.parent / ".env"
load_dotenv(dotenv_path=ENV_FILE)

MONGODB_URI = os.getenv("MONGODB_URI")
DATABASE_NAME = os.getenv("DATABASE_NAME", "payguard_ai")

client = None
database = None

if MONGODB_URI:
    client = MongoClient(
        MONGODB_URI,
        serverSelectionTimeoutMS=5000
    )
    database = client[DATABASE_NAME]


def check_database_connection():
    if client is None:
        print("ERROR: MONGODB_URI was not found in backend/.env")
        return False

    try:
        client.admin.command("ping")
        print("MongoDB Atlas connected successfully!")
        return True

    except Exception as error:
        print("MongoDB connection error:", repr(error))
        return False
