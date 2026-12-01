"""Build the ATS-friendly resume as both PDF and DOCX.

Usage:  python build_resume.py
        (needs: pip install reportlab python-docx)

Edit the text in resume_content.py, then re-run. Design rules kept on purpose for ATS:
single column, real (selectable) text, standard section headings, no icons/images,
no letter-spaced name, full URLs visible, consistent "Mon YYYY - Mon YYYY" dates.
"""
import shutil
from pathlib import Path
from xml.sax.saxutils import escape as esc

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (HRFlowable, KeepTogether, Paragraph,
                                SimpleDocTemplate, Spacer, Table, TableStyle)

import resume_content as C
from resume_docx import build_docx

# ----------------------------------------------------------------------------- STYLE
FONT_DIR = Path("C:/Windows/Fonts")
pdfmetrics.registerFont(TTFont("Calibri", str(FONT_DIR / "calibri.ttf")))
pdfmetrics.registerFont(TTFont("Calibri-Bold", str(FONT_DIR / "calibrib.ttf")))
pdfmetrics.registerFont(TTFont("Calibri-Italic", str(FONT_DIR / "calibrii.ttf")))
pdfmetrics.registerFont(TTFont("Calibri-BoldItalic", str(FONT_DIR / "calibriz.ttf")))
pdfmetrics.registerFontFamily("Calibri", normal="Calibri", bold="Calibri-Bold",
                              italic="Calibri-Italic", boldItalic="Calibri-BoldItalic")

INK = colors.HexColor("#1a1a1a")
MUTED = colors.HexColor("#444444")
ACCENT = colors.HexColor("#1f3a5f")

S = {
    "name": ParagraphStyle("name", fontName="Calibri-Bold", fontSize=22, leading=26,
                           alignment=TA_CENTER, textColor=INK),
    "headline": ParagraphStyle("headline", fontName="Calibri-Bold", fontSize=11.5, leading=15,
                               alignment=TA_CENTER, textColor=ACCENT),
    "contact": ParagraphStyle("contact", fontName="Calibri", fontSize=10, leading=13,
                              alignment=TA_CENTER, textColor=MUTED),
    "h": ParagraphStyle("h", fontName="Calibri-Bold", fontSize=12, leading=14, textColor=ACCENT,
                        spaceBefore=9, spaceAfter=0),
    "body": ParagraphStyle("body", fontName="Calibri", fontSize=10.5, leading=13.2, textColor=INK),
    "role": ParagraphStyle("role", fontName="Calibri", fontSize=10.5, leading=13.2, textColor=INK),
    "date": ParagraphStyle("date", fontName="Calibri-Bold", fontSize=10.5, leading=13.2,
                           textColor=INK, alignment=2),
    "bullet": ParagraphStyle("bullet", fontName="Calibri", fontSize=10.5, leading=13.2,
                             textColor=INK, leftIndent=12, bulletIndent=2, spaceBefore=1),
}

PAGE_W, _ = A4
MARGIN_X = 16 * mm
# SimpleDocTemplate's frame adds 6pt padding per side; size tables to what's left
CONTENT_W = PAGE_W - 2 * MARGIN_X - 12


def heading(text):
    return [Paragraph(esc(text.upper()), S["h"]),
            HRFlowable(width="100%", thickness=0.8, color=ACCENT, spaceBefore=2, spaceAfter=5)]


def left_right(left_html, right_text):
    """One visual line: left text + right-aligned date (extracts as a single text line)."""
    t = Table([[Paragraph(left_html, S["role"]), Paragraph(esc(right_text), S["date"])]],
              colWidths=[CONTENT_W * 0.74, CONTENT_W * 0.26])
    t.setStyle(TableStyle([
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 0), ("RIGHTPADDING", (0, 0), (-1, -1), 0),
        ("TOPPADDING", (0, 0), (-1, -1), 0), ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
    ]))
    return t


class BulletParagraph(Paragraph):
    """Paragraph whose bullet is a drawn dot, not a glyph.

    Bullet characters get embedded as font codes that many PDF text extractors (and so
    many ATS parsers) cannot map back to text, producing junk like "(cid:127)". A drawn
    shape keeps the visual bullet while the extracted text stays clean.
    """

    def draw(self):
        super().draw()
        st = self.style
        r = st.fontSize * 0.13
        self.canv.setFillColor(st.textColor)
        self.canv.circle(st.bulletIndent + r + 1, self.height - st.fontSize * 0.62, r,
                         stroke=0, fill=1)


def bullets(items):
    return [BulletParagraph(esc(b), S["bullet"]) for b in items]


def build_pdf(out_path):
    story = [
        Paragraph(esc(C.NAME), S["name"]),
        Paragraph(esc(C.HEADLINE), S["headline"]),
        Paragraph(f'{esc(C.LOCATION)} | {esc(C.PHONE)} | '
                  f'<a href="mailto:{C.EMAIL}">{esc(C.EMAIL)}</a>', S["contact"]),
        Paragraph(" | ".join(
            f'<a href="{url}" color="#1f3a5f">{esc(C.short_url(url))}</a>'
            for _label, url in C.LINKS), S["contact"]),
    ]

    story += heading("Professional Summary")
    story.append(Paragraph(esc(C.SUMMARY), S["body"]))

    story += heading("Technical Skills")
    for label, value in C.SKILLS:
        story.append(Paragraph(f"<b>{esc(label)}:</b> {esc(value)}", S["body"]))

    story += heading("Professional Experience")
    for i, job in enumerate(C.EXPERIENCE):
        block = [left_right(f"<b>{esc(job['title'])}</b> | {esc(job['org'])}", job["dates"])]
        block += bullets(job["bullets"])
        if i < len(C.EXPERIENCE) - 1:
            block.append(Spacer(1, 5))
        story.append(KeepTogether(block))

    story += heading("Projects")
    for i, p in enumerate(C.PROJECTS):
        block = [Paragraph(f"<b>{esc(p['name'])}</b> | <i>{esc(p['stack'])}</i>", S["role"])]
        block += bullets(p["bullets"])
        if i < len(C.PROJECTS) - 1:
            block.append(Spacer(1, 5))
        story.append(KeepTogether(block))

    story += heading("Education")
    for degree, school, years in C.EDUCATION:
        story.append(left_right(f"<b>{esc(degree)}</b> | {esc(school)}", years))
        story.append(Spacer(1, 2))

    story += heading("Languages")
    story.append(Paragraph(esc(C.LANGUAGES), S["body"]))

    doc = SimpleDocTemplate(
        str(out_path), pagesize=A4,
        leftMargin=MARGIN_X, rightMargin=MARGIN_X, topMargin=13 * mm, bottomMargin=12 * mm,
        title=C.DOC_TITLE, author=C.NAME, subject="Resume", keywords=C.DOC_KEYWORDS,
        creator=C.NAME,
    )
    doc.build(story)


if __name__ == "__main__":
    here = Path(__file__).parent
    for suffix, builder in ((".pdf", build_pdf), (".docx", build_docx)):
        out = here / f"{C.FILE_STEM}{suffix}"
        builder(out)
        print(f"Wrote {out}")

    # The portfolio site serves the PDF from public/ (linked via profile.resume in
    # src/data/profile.ts), so keep that copy in step with every rebuild.
    public = here.parent / "public"
    if public.is_dir():
        site_copy = public / f"{C.FILE_STEM}.pdf"
        shutil.copyfile(here / f"{C.FILE_STEM}.pdf", site_copy)
        print(f"Copied to {site_copy}")
