"""Write the resume as an ATS-friendly .docx (python-docx).

Same layout rules as the PDF: one column, everything in the body (no headers, footers,
text boxes or tables), real Word bullets rather than typed symbols, a right-aligned tab
for dates, and full URLs visible as text.
"""
from docx import Document
from docx.enum.style import WD_STYLE_TYPE
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_LINE_SPACING, WD_TAB_ALIGNMENT
from docx.opc.constants import RELATIONSHIP_TYPE as RT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Mm, Pt, RGBColor

import resume_content as C

FONT = "Calibri"
INK = RGBColor(0x1A, 0x1A, 0x1A)
MUTED = RGBColor(0x44, 0x44, 0x44)
ACCENT = RGBColor(0x1F, 0x3A, 0x5F)
BODY_PT = 10.5
LINE_PT = 13.2

PAGE_W, PAGE_H = Mm(210), Mm(297)  # A4
MARGIN_X = Mm(18)
TEXT_W = PAGE_W - 2 * MARGIN_X

# Elements that may follow <w:pBdr> inside <w:pPr>; Word rejects out-of-order children.
_PBDR_SUCCESSORS = ("w:shd", "w:tabs", "w:suppressAutoHyphens", "w:kinsoku", "w:wordWrap",
                    "w:overflowPunct", "w:topLinePunct", "w:autoSpaceDE", "w:autoSpaceDN",
                    "w:bidi", "w:adjustRightInd", "w:snapToGrid", "w:spacing", "w:ind",
                    "w:contextualSpacing", "w:mirrorIndents", "w:suppressOverlap", "w:jc",
                    "w:textDirection", "w:textAlignment", "w:textboxTightWrap",
                    "w:outlineLvl", "w:divId", "w:cnfStyle", "w:rPr", "w:sectPr",
                    "w:pPrChange")


def _set_font(style_or_run, name, size=None, bold=None, color=None):
    """Set a concrete font, removing theme-font attributes (which would otherwise win)."""
    font = style_or_run.font
    font.name = name
    rfonts = style_or_run.element.get_or_add_rPr().get_or_add_rFonts()
    for attr in ("w:asciiTheme", "w:hAnsiTheme", "w:eastAsiaTheme", "w:cstheme"):
        rfonts.attrib.pop(qn(attr), None)
    for attr in ("w:ascii", "w:hAnsi", "w:eastAsia", "w:cs"):
        rfonts.set(qn(attr), name)
    if size is not None:
        font.size = Pt(size)
    if bold is not None:
        font.bold = bold
    if color is not None:
        font.color.rgb = color


def _bottom_border(ppr, color_hex, size_eighths=6, space_pt=1):
    pbdr = OxmlElement("w:pBdr")
    bottom = OxmlElement("w:bottom")
    bottom.set(qn("w:val"), "single")
    bottom.set(qn("w:sz"), str(size_eighths))
    bottom.set(qn("w:space"), str(space_pt))
    bottom.set(qn("w:color"), color_hex)
    pbdr.append(bottom)
    ppr.insert_element_before(pbdr, *_PBDR_SUCCESSORS)


def _tight(pf, before=0, after=0):
    pf.space_before = Pt(before)
    pf.space_after = Pt(after)
    pf.line_spacing_rule = WD_LINE_SPACING.EXACTLY
    pf.line_spacing = Pt(LINE_PT)


def _setup_styles(doc):
    normal = doc.styles["Normal"]
    _set_font(normal, FONT, BODY_PT, color=INK)
    _tight(normal.paragraph_format)

    h1 = doc.styles["Heading 1"]
    _set_font(h1, FONT, 12, bold=True, color=ACCENT)
    h1.font.italic = False
    pf = h1.paragraph_format
    pf.space_before = Pt(9)
    pf.space_after = Pt(5)
    pf.line_spacing_rule = WD_LINE_SPACING.SINGLE
    pf.keep_with_next = True
    pf.keep_together = True
    _bottom_border(h1.element.get_or_add_pPr(), "1F3A5F")

    bullet = doc.styles["List Bullet"]
    _set_font(bullet, FONT, BODY_PT, color=INK)
    bpf = bullet.paragraph_format
    _tight(bpf, before=1)
    bpf.left_indent = Pt(13)
    bpf.first_line_indent = Pt(-11)

    centered = doc.styles.add_style("Header Line", WD_STYLE_TYPE.PARAGRAPH)
    centered.base_style = normal
    centered.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.CENTER


def _hyperlink(paragraph, url, text, color=ACCENT, size_pt=10):
    """Append a real hyperlink whose visible text is `text`."""
    r_id = paragraph.part.relate_to(url, RT.HYPERLINK, is_external=True)
    link = OxmlElement("w:hyperlink")
    link.set(qn("r:id"), r_id)
    run = paragraph.add_run(text)
    run.font.color.rgb = color
    run.font.size = Pt(size_pt)
    link.append(run._r)  # moves the run inside the hyperlink element
    paragraph._p.append(link)


def _heading(doc, text):
    doc.add_paragraph(text.upper(), style="Heading 1")


def _left_right(doc, bold_left, rest_left, right, before=0, keep_next=True):
    """'Title | Org' on the left, date right-aligned via a right tab (no tables)."""
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(before)
    p.paragraph_format.keep_with_next = keep_next
    p.paragraph_format.tab_stops.add_tab_stop(TEXT_W, WD_TAB_ALIGNMENT.RIGHT)
    p.add_run(bold_left).bold = True
    p.add_run(f" | {rest_left}\t")
    p.add_run(right).bold = True
    return p


def _bullets(doc, items):
    for i, text in enumerate(items):
        p = doc.add_paragraph(text, style="List Bullet")
        p.paragraph_format.keep_with_next = i < len(items) - 1


def build_docx(out_path):
    doc = Document()
    sec = doc.sections[0]
    sec.page_width, sec.page_height = PAGE_W, PAGE_H
    sec.left_margin = sec.right_margin = MARGIN_X
    sec.top_margin, sec.bottom_margin = Mm(15), Mm(14)
    _setup_styles(doc)

    p = doc.add_paragraph(style="Header Line")
    p.paragraph_format.line_spacing_rule = WD_LINE_SPACING.SINGLE
    _set_font(p.add_run(C.NAME), FONT, 22, bold=True, color=INK)

    p = doc.add_paragraph(style="Header Line")
    p.paragraph_format.space_after = Pt(2)
    _set_font(p.add_run(C.HEADLINE), FONT, 11.5, bold=True, color=ACCENT)

    p = doc.add_paragraph(style="Header Line")
    r = p.add_run(f"{C.LOCATION} | {C.PHONE} | ")
    r.font.size, r.font.color.rgb = Pt(10), MUTED
    _hyperlink(p, f"mailto:{C.EMAIL}", C.EMAIL, color=MUTED)

    p = doc.add_paragraph(style="Header Line")
    for i, (_label, url) in enumerate(C.LINKS):
        if i:
            sep = p.add_run(" | ")
            sep.font.size, sep.font.color.rgb = Pt(10), MUTED
        _hyperlink(p, url, C.short_url(url))

    _heading(doc, "Professional Summary")
    doc.add_paragraph(C.SUMMARY)

    _heading(doc, "Technical Skills")
    for label, value in C.SKILLS:
        p = doc.add_paragraph()
        p.add_run(f"{label}:").bold = True
        p.add_run(f" {value}")

    _heading(doc, "Professional Experience")
    for i, job in enumerate(C.EXPERIENCE):
        _left_right(doc, job["title"], job["org"], job["dates"], before=5 if i else 0)
        _bullets(doc, job["bullets"])

    _heading(doc, "Projects")
    for i, proj in enumerate(C.PROJECTS):
        p = doc.add_paragraph()
        p.paragraph_format.space_before = Pt(5 if i else 0)
        p.paragraph_format.keep_with_next = True
        p.add_run(proj["name"]).bold = True
        p.add_run(" | ")
        p.add_run(proj["stack"]).italic = True
        _bullets(doc, proj["bullets"])

    _heading(doc, "Education")
    for i, (degree, school, years) in enumerate(C.EDUCATION):
        _left_right(doc, degree, school, years, before=2 if i else 0,
                    keep_next=i < len(C.EDUCATION) - 1)

    _heading(doc, "Languages")
    doc.add_paragraph(C.LANGUAGES)

    props = doc.core_properties
    props.title, props.author, props.last_modified_by = C.DOC_TITLE, C.NAME, C.NAME
    props.subject, props.keywords, props.comments = "Resume", C.DOC_KEYWORDS, ""
    doc.save(str(out_path))
