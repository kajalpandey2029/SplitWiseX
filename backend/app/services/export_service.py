import csv
import io
from datetime import date
from typing import List
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle
from app.models.expense import Expense
from app.models.settlement import Settlement


def generate_expenses_csv(expenses: List[Expense]) -> str:
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["ID", "Date", "Title", "Category", "Group", "Paid By", "Amount", "Currency", "Split Method", "Notes"])
    for exp in expenses:
        writer.writerow([
            exp.id,
            exp.expense_date.isoformat(),
            exp.title,
            exp.category,
            exp.group.name if exp.group else "Personal",
            exp.payer.name if exp.payer else exp.paid_by,
            f"{exp.amount:.2f}",
            exp.currency,
            exp.split_method,
            exp.notes or "",
        ])
    return output.getvalue()


def generate_settlements_csv(settlements: List[Settlement]) -> str:
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["ID", "Group", "Payer", "Receiver", "Amount", "Currency", "Method", "Status", "Settled At", "Notes"])
    for st in settlements:
        writer.writerow([
            st.id,
            st.group.name if st.group else st.group_id,
            st.payer.name if st.payer else st.payer_id,
            st.receiver.name if st.receiver else st.receiver_id,
            f"{st.amount:.2f}",
            st.currency,
            st.payment_method,
            st.status,
            st.settled_at.isoformat() if st.settled_at else "",
            st.notes or "",
        ])
    return output.getvalue()


def generate_expenses_pdf(expenses: List[Expense], user_name: str) -> bytes:
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4, title="SplitWiseX Expense Report")
    styles = getSampleStyleSheet()
    elements = [
        Paragraph("SplitWiseX — Expense Report", styles["Title"]),
        Paragraph(f"Generated for: {user_name} | Report Date: {date.today().isoformat()}", styles["Normal"]),
        Spacer(1, 12),
    ]

    total_sum = sum((float(e.amount) for e in expenses), 0.0)
    elements.append(Paragraph(f"Total Expenses: {len(expenses)} | Combined Volume: INR {total_sum:,.2f}", styles["Heading3"]))
    elements.append(Spacer(1, 10))

    table_data = [["Date", "Title", "Category", "Group", "Paid By", "Amount"]]
    for exp in expenses[:200]:
        table_data.append([
            exp.expense_date.isoformat(),
            exp.title[:28],
            exp.category,
            (exp.group.name[:18] if exp.group else "Personal"),
            (exp.payer.name[:16] if exp.payer else str(exp.paid_by)),
            f"{exp.currency} {exp.amount:,.2f}",
        ])

    table = Table(table_data, repeatRows=1)
    table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#4F46E5")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("FONTSIZE", (0, 0), (-1, -1), 8),
        ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#CBD5E1")),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#F8FAFC")]),
        ("PADDING", (0, 0), (-1, -1), 5),
    ]))
    elements.append(table)
    doc.build(elements)
    return buffer.getvalue()
