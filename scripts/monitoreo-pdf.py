import io
import json
import sys
from xml.sax.saxutils import escape

from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import Paragraph, SimpleDocTemplate


def style(name, size, leading, before=0, after=5, bold=False, color="#18263b", keep=False):
    return ParagraphStyle(
        name, fontName="Helvetica-Bold" if bold else "Helvetica",
        fontSize=size, leading=leading, spaceBefore=before, spaceAfter=after,
        textColor=colors.HexColor(color), alignment=TA_LEFT, keepWithNext=keep,
    )


TITLE = style("Title", 22, 26, after=12, bold=True, color="#153465")
PUBLICATION = style("Publication", 14, 18, before=16, bold=True, color="#153465", keep=True)
SECTION = style("Section", 11, 15, before=10, bold=True, keep=True)
ARTICLE = style("Article", 10, 14, before=5, bold=True, keep=True)
BODY = style("Body", 10, 14)
META = style("Meta", 9, 12, color="#45566a")


def footer(canvas, document):
    canvas.setFont("Helvetica", 8)
    canvas.setFillColor(colors.HexColor("#45566a"))
    canvas.drawString(document.leftMargin, 29, "Monitoreo normativo UFEC")
    canvas.drawRightString(document.pagesize[0] - document.rightMargin, 29, f"Página {document.page}")


def render(report):
    output = io.BytesIO()
    doc = SimpleDocTemplate(output, title="Monitoreo normativo UFEC")
    story = []

    def add(text, paragraph_style=BODY, marks=None):
        if not text:
            return
        runs = (marks or {}).get(text)
        if runs:
            formatted = "".join(
                f"<b>{escape(run['text'])}</b>" if run["bold"] else escape(run["text"])
                for run in runs
            )
        else:
            formatted = escape(str(text))
        story.append(Paragraph(formatted, paragraph_style))

    add("Monitoreo normativo penal y ciberdelincuencia", TITLE)
    add(f"{report['hasta']}  ·  {len(report['hallazgos'])} publicaciones", META)
    for finding in report["hallazgos"]:
        marks = finding.get("negritas")
        add(finding["heading"], PUBLICATION)
        add(f"{finding['published']}  ·  {finding['issuer']}  ·  {finding['category']}", META)
        add(finding["title"])
        add(f"Vigencia: {finding.get('vigencia') or 'Por verificar en el documento oficial'}", META)
        for section in finding.get("disposiciones", []):
            add(section["encabezado"], SECTION, marks)
            for line in section["parrafos"]:
                add(line, marks=marks)
            for article in section["articulos"]:
                add(article["encabezado"], ARTICLE, marks)
                for line in article["parrafos"]:
                    add(line, marks=marks)
    if report.get("pendientes"):
        add(f"{len(report['pendientes'])} documentos o consultas quedaron pendientes de revisión.", META)
    doc.build(story, onFirstPage=footer, onLaterPages=footer)
    return output.getvalue()


if __name__ == "__main__":
    sys.stdout.buffer.write(render(json.load(sys.stdin.buffer)))
