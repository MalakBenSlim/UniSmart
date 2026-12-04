import os
from PIL import Image, ImageDraw, ImageFont

BASE_DIR = os.path.dirname(__file__)
OUT_DIR = os.path.join(BASE_DIR, "demo_slides")
os.makedirs(OUT_DIR, exist_ok=True)

S1 = r"C:\Users\malak\.gemini\antigravity\brain\0307228b-c626-4d6a-9856-36a91a0a6f9a\browser_sandbox\screenshots"
S2 = r"C:\Users\malak\.gemini\antigravity\brain\3a9269e4-3765-44bb-8349-b1d3c386e190\browser_sandbox\screenshots"

FRAMES = [
    (1, "ACCUEIL", "Page d'Accueil Publique UniSmart", "http://localhost:4200/", os.path.join(S1, "step_2_shot_1.png")),
    (2, "AUTHENTIFICATION", "Connexion Sécurisée RBAC & Comptes Démo", "http://localhost:4200/login", os.path.join(S2, "step_8_shot_1.png")),
    (3, "ESPACE ADMIN", "Tableau de Bord Administrateur & Donut SVG", "http://localhost:4200/app/admin", os.path.join(S1, "step_6_shot_1.png")),
    (4, "MODULE ACADÉMIQUE", "Gestion des Étudiants, Notes & Emplois du Temps", "http://localhost:4200/app/academic", os.path.join(S2, "step_20_shot_1.png")),
    (5, "CONSOLE SOA", "Simulateur RMI · CORBA · SOAP · REST & XML/XPath", "http://localhost:4200/app/soa-xml", os.path.join(S1, "step_16_shot_1.png")),
    (6, "ESPACE SCOLARITÉ", "Tableau de Bord Responsable Administratif", "http://localhost:4200/app/staff", os.path.join(S2, "step_12_shot_1.png")),
    (7, "DÉMARCHES", "Demandes Administratives & Attestations Officielles", "http://localhost:4200/app/requests", os.path.join(S2, "step_14_shot_1.png")),
    (8, "ESPACE ENSEIGNANT", "Tableau de Bord Enseignant & Suivi Pédagogique", "http://localhost:4200/app/teacher", os.path.join(S2, "step_16_shot_1.png")),
    (9, "SMART ADVISOR", "Détection des Risques & Recommandations Explicables", "http://localhost:4200/app/advisor", os.path.join(S2, "step_18_shot_1.png")),
    (10, "AI EXAM GENERATOR", "Import PDF & Édition des Questions avant Publication", "http://localhost:4200/app/exams", os.path.join(S1, "step_22_shot_1.png")),
    (11, "ESPACE ÉTUDIANT", "Tableau de Bord Étudiant, Mention & Relevé PDF", "http://localhost:4200/app/student", os.path.join(S1, "step_24_shot_1.png")),
    (12, "QUIZ ÉTUDIANT", "Passage Interactif du Quiz & Correction Détaillée", "http://localhost:4200/app/exams", os.path.join(S2, "step_28_shot_1.png")),
    (13, "TUTORAT", "Student Tutoring System & Évaluation par Étoiles", "http://localhost:4200/app/tutoring", os.path.join(S2, "step_22_shot_1.png")),
    (14, "RENDEZ-VOUS", "Disponibilités & Réservation Sans Double Créneau", "http://localhost:4200/app/appointments", os.path.join(S2, "step_24_shot_1.png")),
    (15, "RESSOURCES", "Salles, Laboratoires & Calendrier Anti-Conflit", "http://localhost:4200/app/rooms", os.path.join(S2, "step_26_shot_1.png")),
]

W, H = 1920, 1080
NAVY = (15, 23, 42)
BLUE = (37, 99, 235)
BLUE_BG = (219, 234, 254)
BG = (241, 245, 249)
WHITE = (255, 255, 255)
BORDER = (203, 213, 225)
MUTED = (100, 116, 139)

def load_font(size, bold=False):
    for p in ([
        "C:/Windows/Fonts/segoeuib.ttf" if bold else "C:/Windows/Fonts/segoeui.ttf",
        "C:/Windows/Fonts/arialbd.ttf" if bold else "C:/Windows/Fonts/arial.ttf",
    ]):
        if os.path.exists(p):
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()

F_TAG = load_font(15, True)
F_TITLE = load_font(34, True)
F_SUB = load_font(20, False)

for num, tag, title, url, shot_path in FRAMES:
    img = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(img)

    # Compact top bar
    d.rectangle([0, 0, W, 92], fill=WHITE)
    d.line([0, 92, W, 92], fill=BORDER, width=2)
    d.rounded_rectangle([50, 22, 260, 56], radius=14, fill=BLUE_BG)
    d.text((66, 30), tag, fill=BLUE, font=F_TAG)
    d.text((280, 23), title, fill=NAVY, font=F_TITLE)
    d.text((W - 440, 32), f"{url}  ·  {num}/15", fill=MUTED, font=F_SUB)

    # Large screenshot viewport
    fx, fy, fw, fh = 48, 112, W - 96, H - 136
    d.rounded_rectangle([fx - 3, fy - 3, fx + fw + 3, fy + fh + 3], radius=14, fill=WHITE, outline=BORDER, width=2)

    if os.path.exists(shot_path):
        shot = Image.open(shot_path).convert("RGB")
        shot.thumbnail((fw, fh), Image.Resampling.LANCZOS)
        ox = fx + (fw - shot.width) // 2
        oy = fy + (fh - shot.height) // 2
        img.paste(shot, (ox, oy))

    out_path = os.path.join(OUT_DIR, f"demo_{num:02d}.png")
    img.save(out_path, "PNG")
    print("Généré :", out_path)
