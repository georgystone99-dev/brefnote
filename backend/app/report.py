from datetime import datetime
from typing import Optional

from fpdf import FPDF
from fpdf.enums import XPos, YPos

FONT_FAMILY = "DejaVu"
FONT_PATH = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
FONT_SIZE = 11
TITLE_FONT_SIZE = 18
SECTION_FONT_SIZE = 13
BOLD = "B"

_FRENCH_MONTHS = (
    "janvier",
    "février",
    "mars",
    "avril",
    "mai",
    "juin",
    "juillet",
    "août",
    "septembre",
    "octobre",
    "novembre",
    "décembre",
)


class ReportService:
    @staticmethod
    def _format_date(date: Optional[datetime]) -> str:
        if date is None:
            return ""
        return f"{date.day} {_FRENCH_MONTHS[date.month - 1]} {date.year}"

    def _add_section_title(self, pdf: FPDF, title: str) -> None:
        pdf.set_font(FONT_FAMILY, BOLD, SECTION_FONT_SIZE)
        pdf.cell(0, 10, title, border=0, new_x=XPos.LMARGIN, new_y=YPos.NEXT, align="L")
        pdf.set_font(FONT_FAMILY, "", FONT_SIZE)

    def _add_summary(self, pdf: FPDF, summary: Optional[dict], heading: str) -> None:
        pdf.set_font(FONT_FAMILY, BOLD, SECTION_FONT_SIZE)
        pdf.cell(0, 10, heading, border=0, new_x=XPos.LMARGIN, new_y=YPos.NEXT, align="L")
        pdf.set_font(FONT_FAMILY, "", FONT_SIZE)

        summary_text = (summary or {}).get("summary") or ""
        if summary_text:
            pdf.cell(0, 8, summary_text, border=0, new_x=XPos.LMARGIN, new_y=YPos.NEXT, align="L")

        items_by_key = (
            ("key_points", "Points clés", "Key points"),
            ("decisions", "Décisions", "Decisions"),
            ("action_items", "Actions", "Action items"),
        )
        for key, french_label, english_label in items_by_key:
            items = (summary or {}).get(key) or []
            if not items:
                continue
            label = french_label if heading.startswith("Résumé") else english_label
            pdf.set_font(FONT_FAMILY, BOLD, FONT_SIZE)
            pdf.cell(0, 8, label, border=0, new_x=XPos.LMARGIN, new_y=YPos.NEXT, align="L")
            pdf.set_font(FONT_FAMILY, "", FONT_SIZE)
            for item in items:
                pdf.multi_cell(0, 6, f"- {self._format_item(item)}", border=0, align="L", new_x=XPos.LMARGIN, new_y=YPos.NEXT)
        pdf.ln(2)

    @staticmethod
    def _format_item(item: object) -> str:
        if isinstance(item, dict):
            task = item.get("task") or item.get("description") or ""
            owner = item.get("owner")
            deadline = item.get("deadline")
            parts = [task]
            if owner:
                parts.append(f"Owner : {owner}")
            if deadline:
                parts.append(f"Deadline : {deadline}")
            return ", ".join(parts)
        return str(item)

    def generate_report_pdf(
        self,
        title: str,
        date: Optional[datetime],
        transcript: str,
        french_summary: Optional[dict] = None,
        english_summary: Optional[dict] = None,
    ) -> bytes:
        pdf = FPDF()
        pdf.add_page()
        pdf.set_auto_page_break(auto=True, margin=15)
        pdf.add_font(FONT_FAMILY, "", FONT_PATH)
        pdf.add_font(FONT_FAMILY, BOLD, FONT_PATH)
        pdf.set_font(FONT_FAMILY, "", FONT_SIZE)

        pdf.set_font(FONT_FAMILY, BOLD, TITLE_FONT_SIZE)
        pdf.cell(0, 14, title, border=0, new_x=XPos.LMARGIN, new_y=YPos.NEXT, align="C")
        pdf.set_font(FONT_FAMILY, "", 12)
        pdf.cell(0, 8, f"Date : {self._format_date(date)}", border=0, new_x=XPos.LMARGIN, new_y=YPos.NEXT, align="C")
        pdf.ln(6)

        self._add_section_title(pdf, "Transcription")
        pdf.set_font(FONT_FAMILY, "", FONT_SIZE)
        pdf.multi_cell(0, 6, transcript, border=0, align="L", new_x=XPos.LMARGIN, new_y=YPos.NEXT)
        pdf.ln(4)

        self._add_summary(pdf, french_summary, "Résumé (Français)")
        self._add_summary(pdf, english_summary, "Summary (English)")

        return bytes(pdf.output())


report_service = ReportService()
