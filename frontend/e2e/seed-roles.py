"""Create synthetic role accounts only in the isolated Playwright database."""

import os
import sys

# Python places the script directory on sys.path, not the selected working
# directory. Add the backend root so this helper can import the backend package.
sys.path.insert(0, os.getcwd())

from app.main import app  # noqa: F401 - imports all database models
from app.auth.security import get_password_hash
from app.db.database import Base, SessionLocal, engine
from app.models.user import User, UserRole
import fitz
from PIL import Image, ImageDraw, ImageFont


TEST_PASSWORD = "Velora-E2E-Only-Password-2046!"
TEST_USERS = (
    ("Velora E2E Admin", "velora.e2e.admin@example.com", UserRole.ADMIN),
    ("Velora E2E Researcher A", "velora.e2e.researcher-a@example.com", UserRole.DOCTOR),
    ("Velora E2E Researcher B", "velora.e2e.researcher-b@example.com", UserRole.DOCTOR),
)

Base.metadata.create_all(bind=engine)
with SessionLocal() as db:
    for full_name, email, role in TEST_USERS:
        if db.query(User).filter_by(email=email).first() is None:
            db.add(User(
                full_name=full_name,
                email=email,
                hashed_password=get_password_hash(TEST_PASSWORD),
                role=role,
                is_verified=True,
                is_active=True,
            ))
    db.commit()
engine.dispose()

fixture_directory = os.environ["VELORA_E2E_DIRECTORY"]
pdf = fitz.open()
page = pdf.new_page()
page.insert_text((72, 72), "SYNTHETIC E2E DOCUMENT - marker SAMPLE-CODE-ALPHA")
pdf.save(os.path.join(fixture_directory, "synthetic-trial-document.pdf"))
image = Image.new("RGB", (1800, 500), "white")
draw = ImageDraw.Draw(image)
font_path = r"C:\Windows\Fonts\arial.ttf"
font = ImageFont.truetype(font_path, 54) if os.path.exists(font_path) else ImageFont.load_default()
draw.text((80, 100), "SYNTHETIC OCR TEST MARKER", fill="black", font=font)
draw.text((80, 240), "IMAGE-ALPHA-2046", fill="black", font=font)
image.save(os.path.join(fixture_directory, "synthetic-ocr-fixture.jpg"), quality=95)
Image.new("RGB", (1400, 900), "white").save(os.path.join(fixture_directory, "synthetic-unreadable-fixture.png"))
