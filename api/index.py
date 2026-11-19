import os
from fastapi import FastAPI, HTTPException
from supabase import create_client, Client
from dotenv import load_dotenv

load_dotenv(".env.local")  # Used when running Uvicorn locally
app = FastAPI(title="Esha's Portfolio API")

# Your current anon key is enough for publicly readable portfolio tables.
url = os.environ.get("SUPABASE_URL") or os.environ.get("NEXT_PUBLIC_SUPABASE_URL")
key = os.environ.get("SUPABASE_ANON_KEY") or os.environ.get("NEXT_PUBLIC_SUPABASE_ANON_KEY")
if not url or not key:
    raise RuntimeError("Set SUPABASE_URL and SUPABASE_ANON_KEY in your environment")

supabase: Client = create_client(url, key)


def read_table(name: str, order_column: str, descending: bool = False):
    try:
        result = (
            supabase.table(name)
            .select("*")
            .order(order_column, desc=descending)
            .execute()
        )
        return result.data or []
    except Exception as exc:
        # Don't expose database internals or credentials to visitors.
        print(f"Failed reading {name}: {type(exc).__name__}: {exc}")
        raise HTTPException(status_code=502, detail="Portfolio data temporarily unavailable") from exc


@app.get("/api/health")
def health():
    return {"status": "ok"}


@app.get("/api/experience")
def experience():
    return read_table("experience", "start_date", descending=True)


@app.get("/api/projects")
def projects():
    return read_table("projects", "id")


@app.get("/api/skills")
def skills():
    return read_table("skills", "sort_order")


@app.get("/api/hackathons")
def hackathons():
    return read_table("hackathons", "sort_order")
