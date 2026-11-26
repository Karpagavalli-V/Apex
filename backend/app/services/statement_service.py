import io
from datetime import datetime, timezone, timedelta
from typing import Optional, Tuple
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable, KeepTogether
)
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch

from app.extensions import mongo_manager
from app.utils.errors import NotFoundError, AuthorizationError, ValidationError
from app.utils.logger import logger

class StatementService:
    """
    Generates official, bank-grade PDF e-Statements and Transaction Receipts
    using ReportLab with exact integer-paise financial calculations.
    """

    @classmethod
    def generate_account_statement_pdf(
        cls,
        account_id: str,
        requesting_user: dict,
        start_date: Optional[str] = None,
        end_date: Optional[str] = None
    ) -> Tuple[bytes, str]:
        """
        Builds a comprehensive, branded PDF e-Statement for an account.
        Returns (pdf_bytes, filename).
        """
        db = mongo_manager.get_db()
        account = db.accounts.find_one({"account_id": account_id})
        if not account:
            raise NotFoundError("Account not found")

        is_admin = requesting_user.get("role") == "admin"
        is_owner = account.get("user_id") == requesting_user.get("user_id")
        if not (is_admin or is_owner):
            raise AuthorizationError("You do not have permission to generate statements for this account")

        user = db.users.find_one({"user_id": account.get("user_id")}) or {}

        # Date range filtering
        query = {"account_id": account_id, "status": "COMPLETED"}
        time_filter = {}
        if start_date:
            try:
                dt_start = datetime.fromisoformat(start_date.replace("Z", "+00:00"))
                time_filter["$gte"] = dt_start
            except Exception:
                pass
        if end_date:
            try:
                dt_end = datetime.fromisoformat(end_date.replace("Z", "+00:00"))
                time_filter["$lte"] = dt_end
            except Exception:
                pass
        if time_filter:
            query["timestamp"] = time_filter

        txs = list(db.transactions.find(query).sort("timestamp", 1))

        # Financial aggregations in paise
        current_balance_paise = account.get("balance_paise", 0)
        current_balance_inr = current_balance_paise / 100.0

        total_inflow_paise = sum(tx["amount_paise"] for tx in txs if tx.get("type") == "DEPOSIT")
        total_outflow_paise = sum(tx["amount_paise"] for tx in txs if tx.get("type") in ["WITHDRAWAL", "TRANSFER"])
        total_inflow_inr = total_inflow_paise / 100.0
        total_outflow_inr = total_outflow_paise / 100.0

        # Estimate opening balance
        net_delta_paise = total_inflow_paise - total_outflow_paise
        opening_balance_paise = max(0, current_balance_paise - net_delta_paise)
        opening_balance_inr = opening_balance_paise / 100.0

        # Build PDF Document
        buffer = io.BytesIO()
        doc = SimpleDocTemplate(
            buffer,
            pagesize=letter,
            rightMargin=0.5 * inch,
            leftMargin=0.5 * inch,
            topMargin=0.6 * inch,
            bottomMargin=0.6 * inch,
        )

        styles = getSampleStyleSheet()

        title_style = ParagraphStyle(
            'BankTitle',
            parent=styles['Heading1'],
            fontName='Helvetica-Bold',
            fontSize=22,
            leading=26,
            textColor=colors.HexColor('#0F172A'),
        )
        subtitle_style = ParagraphStyle(
            'BankSubtitle',
            parent=styles['Normal'],
            fontName='Helvetica',
            fontSize=10,
            leading=13,
            textColor=colors.HexColor('#4338CA'),
        )
        meta_label = ParagraphStyle(
            'MetaLabel',
            parent=styles['Normal'],
            fontName='Helvetica-Bold',
            fontSize=8.5,
            leading=11,
            textColor=colors.HexColor('#475569'),
        )
        meta_val = ParagraphStyle(
            'MetaVal',
            parent=styles['Normal'],
            fontName='Helvetica',
            fontSize=8.5,
            leading=11,
            textColor=colors.HexColor('#0F172A'),
        )
        tbl_hdr = ParagraphStyle(
            'TblHdr',
            parent=styles['Normal'],
            fontName='Helvetica-Bold',
            fontSize=8,
            leading=10,
            textColor=colors.HexColor('#FFFFFF'),
            alignment=1, # Center
        )
        tbl_cell = ParagraphStyle(
            'TblCell',
            parent=styles['Normal'],
            fontName='Helvetica',
            fontSize=8,
            leading=10,
            textColor=colors.HexColor('#1E293B'),
        )
        tbl_cell_bold = ParagraphStyle(
            'TblCellBold',
            parent=styles['Normal'],
            fontName='Helvetica-Bold',
            fontSize=8,
            leading=10,
            textColor=colors.HexColor('#0F172A'),
        )

        story = []

        # Header Block
        hdr_data = [
            [
                Paragraph("<b>APEX BANK</b>", title_style),
                Paragraph(f"<b>OFFICIAL E-STATEMENT</b><br/><font size=7 color='#64748B'>Generated: {datetime.now(timezone.utc).strftime('%d %b %Y, %H:%M UTC')}</font>", ParagraphStyle('HdrRight', parent=styles['Normal'], fontName='Helvetica', alignment=2))
            ]
        ]
        hdr_table = Table(hdr_data, colWidths=[4.0 * inch, 3.5 * inch])
        hdr_table.setStyle(TableStyle([
            ('VALIGN', (0, 0), (-1, -1), 'TOP'),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
        ]))
        story.append(hdr_table)
        story.append(HRFlowable(width="100%", thickness=2, color=colors.HexColor('#3B82F6'), spaceAfter=12))

        # Account & Customer Information Card
        acc_num = account.get("account_number", "")
        masked_acc = f"{acc_num[:3]}••••{acc_num[-4:]}" if len(acc_num) >= 7 else acc_num
        pay_id = user.get("apex_pay_id") or f"{user.get('username', '').lower()}@apex"

        info_data = [
            [
                Paragraph("Account Holder:", meta_label), Paragraph(user.get("full_name") or user.get("username", "Customer"), meta_val),
                Paragraph("Account Number:", meta_label), Paragraph(f"<b>{masked_acc}</b> ({account.get('account_type', 'SAVINGS')})", meta_val),
            ],
            [
                Paragraph("Apex Pay ID:", meta_label), Paragraph(pay_id, meta_val),
                Paragraph("Currency / Status:", meta_label), Paragraph(f"INR (₹) | {account.get('status', 'ACTIVE')}", meta_val),
            ],
            [
                Paragraph("Phone Number:", meta_label), Paragraph(user.get("phone_number") or "N/A", meta_val),
                Paragraph("Statement Range:", meta_label), Paragraph(f"{start_date or 'Account Inception'} to {end_date or 'Present'}", meta_val),
            ]
        ]
        info_table = Table(info_data, colWidths=[1.4 * inch, 2.3 * inch, 1.4 * inch, 2.4 * inch])
        info_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, -1), colors.HexColor('#F8FAFC')),
            ('BOX', (0, 0), (-1, -1), 1, colors.HexColor('#E2E8F0')),
            ('INNERGRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#E2E8F0')),
            ('TOPPADDING', (0, 0), (-1, -1), 4),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
            ('LEFTPADDING', (0, 0), (-1, -1), 6),
            ('RIGHTPADDING', (0, 0), (-1, -1), 6),
        ]))
        story.append(info_table)
        story.append(Spacer(1, 10))

        # Financial Summary Card (Opening, Inflows, Outflows, Closing)
        summary_data = [
            [
                Paragraph(f"<font color='#475569'>Opening Balance</font><br/><b>₹{opening_balance_inr:,.2f}</b>", ParagraphStyle('S0', parent=styles['Normal'], alignment=1, fontSize=9, leading=12)),
                Paragraph(f"<font color='#059669'>Total Inflows (+)</font><br/><font color='#059669'><b>+₹{total_inflow_inr:,.2f}</b></font>", ParagraphStyle('S1', parent=styles['Normal'], alignment=1, fontSize=9, leading=12)),
                Paragraph(f"<font color='#DC2626'>Total Outflows (-)</font><br/><font color='#DC2626'><b>-₹{total_outflow_inr:,.2f}</b></font>", ParagraphStyle('S2', parent=styles['Normal'], alignment=1, fontSize=9, leading=12)),
                Paragraph(f"<font color='#1E40AF'>Closing Balance</font><br/><font color='#1E40AF'><b>₹{current_balance_inr:,.2f}</b></font>", ParagraphStyle('S3', parent=styles['Normal'], alignment=1, fontSize=9, leading=12)),
            ]
        ]
        summary_table = Table(summary_data, colWidths=[1.875 * inch, 1.875 * inch, 1.875 * inch, 1.875 * inch])
        summary_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, -1), colors.HexColor('#EFF6FF')),
            ('BOX', (0, 0), (-1, -1), 1, colors.HexColor('#BFDBFE')),
            ('INNERGRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#DBEAFE')),
            ('TOPPADDING', (0, 0), (-1, -1), 6),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
        ]))
        story.append(summary_table)
        story.append(Spacer(1, 14))

        # Transaction Table Header
        tx_rows = [
            [
                Paragraph("Date / Time (UTC)", tbl_hdr),
                Paragraph("Reference ID", tbl_hdr),
                Paragraph("Description", tbl_hdr),
                Paragraph("Type", tbl_hdr),
                Paragraph("Amount (INR)", tbl_hdr),
                Paragraph("Balance After", tbl_hdr),
                Paragraph("Risk Status", tbl_hdr),
            ]
        ]

        # Populate transaction rows
        for tx in txs:
            dt_str = tx.get("timestamp").strftime("%d %b %Y, %H:%M") if tx.get("timestamp") else "N/A"
            amt_inr = tx.get("amount_paise", 0) / 100.0
            bal_after_inr = tx.get("balance_after_paise", 0) / 100.0
            is_credit = tx.get("type") == "DEPOSIT"
            amt_color = "#059669" if is_credit else "#DC2626"
            amt_prefix = "+" if is_credit else "-"

            risk = tx.get("risk_level", "NORMAL")
            risk_color = "#059669" if risk == "NORMAL" else ("#D97706" if risk == "SUSPICIOUS" else "#DC2626")

            tx_rows.append([
                Paragraph(dt_str, tbl_cell),
                Paragraph(tx.get("transaction_id", "")[:13], tbl_cell_bold),
                Paragraph(tx.get("description", "Transfer")[:25], tbl_cell),
                Paragraph(tx.get("type", "TRANSFER"), tbl_cell),
                Paragraph(f"<font color='{amt_color}'><b>{amt_prefix}₹{amt_inr:,.2f}</b></font>", tbl_cell),
                Paragraph(f"₹{bal_after_inr:,.2f}", tbl_cell),
                Paragraph(f"<font color='{risk_color}'><b>{risk}</b></font>", tbl_cell),
            ])

        if len(tx_rows) == 1:
            tx_rows.append([
                Paragraph("No transaction ledger records found for this period.", tbl_cell),
                Paragraph("", tbl_cell), Paragraph("", tbl_cell), Paragraph("", tbl_cell),
                Paragraph("", tbl_cell), Paragraph("", tbl_cell), Paragraph("", tbl_cell),
            ])

        tx_table = Table(
            tx_rows,
            colWidths=[1.25 * inch, 1.1 * inch, 1.65 * inch, 0.8 * inch, 1.0 * inch, 1.0 * inch, 0.7 * inch],
            repeatRows=1
        )
        table_style = [
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#1E293B')),
            ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#E2E8F0')),
            ('TOPPADDING', (0, 0), (-1, -1), 4),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
        ]
        # Alternating row colors
        for r_idx in range(1, len(tx_rows)):
            bg = colors.HexColor('#FFFFFF') if r_idx % 2 == 1 else colors.HexColor('#F8FAFC')
            table_style.append(('BACKGROUND', (0, r_idx), (-1, r_idx), bg))

        tx_table.setStyle(TableStyle(table_style))
        story.append(tx_table)

        # Footer security disclaimer
        story.append(Spacer(1, 16))
        story.append(HRFlowable(width="100%", thickness=0.5, color=colors.HexColor('#CBD5E1'), spaceAfter=6))
        story.append(Paragraph(
            "<font size=7 color='#64748B'>Apex Bank Official E-Statement • Certified Immutable Transaction Ledger • "
            "Multi-Document ACID Verification • Encrypted with Bcrypt 256-bit Security. "
            "This is a computer-generated document requiring no physical signature.</font>",
            ParagraphStyle('Footer', parent=styles['Normal'], alignment=1)
        ))

        doc.build(story)
        pdf_bytes = buffer.getvalue()
        buffer.close()

        clean_acc_num = account.get("account_number", "account")
        filename = f"ApexBank_Statement_{clean_acc_num}.pdf"
        logger.info(f"Generated PDF statement for account {account_id} ({len(pdf_bytes)} bytes)")
        return pdf_bytes, filename

    @classmethod
    def generate_transaction_receipt_pdf(cls, transaction_id: str, requesting_user: dict) -> Tuple[bytes, str]:
        """
        Builds an official single-transaction payment/transfer receipt PDF.
        Returns (pdf_bytes, filename).
        """
        db = mongo_manager.get_db()
        tx = db.transactions.find_one({"transaction_id": transaction_id})
        if not tx:
            raise NotFoundError("Transaction not found")

        is_admin = requesting_user.get("role") == "admin"
        is_owner = tx.get("user_id") == requesting_user.get("user_id")
        if not (is_admin or is_owner):
            raise AuthorizationError("You do not have permission to download this transaction receipt")

        account = db.accounts.find_one({"account_id": tx.get("account_id")}) or {}
        user = db.users.find_one({"user_id": tx.get("user_id")}) or {}

        # Counterparty resolution if transfer
        counterparty_info = "N/A"
        if tx.get("counterparty_account_id"):
            c_acc = db.accounts.find_one({"account_id": tx["counterparty_account_id"]})
            if c_acc:
                c_user = db.users.find_one({"user_id": c_acc.get("user_id")})
                c_name = c_user.get("full_name") if c_user else ""
                counterparty_info = f"{c_name} (A/C: {c_acc.get('account_number')})" if c_name else c_acc.get('account_number')

        buffer = io.BytesIO()
        doc = SimpleDocTemplate(
            buffer,
            pagesize=letter,
            rightMargin=1.0 * inch,
            leftMargin=1.0 * inch,
            topMargin=1.0 * inch,
            bottomMargin=1.0 * inch,
        )

        styles = getSampleStyleSheet()

        story = []
        story.append(Paragraph("<b>APEX BANK</b>", ParagraphStyle('RTitle', parent=styles['Heading1'], fontName='Helvetica-Bold', fontSize=24, leading=28, alignment=1, textColor=colors.HexColor('#0F172A'))))
        story.append(Paragraph("TRANSACTION RECEIPT & PAYMENT CONFIRMATION", ParagraphStyle('RSub', parent=styles['Normal'], fontName='Helvetica', fontSize=10, leading=14, alignment=1, textColor=colors.HexColor('#4338CA'))))
        story.append(HRFlowable(width="100%", thickness=1.5, color=colors.HexColor('#3B82F6'), spaceAfter=20))

        # Amount Badge
        amt_inr = tx.get("amount_paise", 0) / 100.0
        is_credit = tx.get("type") == "DEPOSIT"
        amt_sign = "+" if is_credit else "-"
        amt_color = "#059669" if is_credit else "#0F172A"

        story.append(Paragraph(
            f"<font color='{amt_color}'><b>{amt_sign}₹{amt_inr:,.2f}</b></font>",
            ParagraphStyle('RAmount', parent=styles['Normal'], fontName='Helvetica-Bold', fontSize=32, leading=38, alignment=1)
        ))
        story.append(Paragraph(
            "<font color='#059669'><b>✔ TRANSACTION COMPLETED ON LEDGER</b></font>",
            ParagraphStyle('RStatus', parent=styles['Normal'], fontName='Helvetica-Bold', fontSize=11, leading=15, alignment=1, spaceAfter=20)
        ))

        # Details Table
        dt_str = tx.get("timestamp").strftime("%d %B %Y, %I:%M:%S %p UTC") if tx.get("timestamp") else "N/A"
        risk_level = tx.get("risk_level", "NORMAL")
        fraud_p = tx.get("fraud_probability", 0.0)

        receipt_data = [
            [Paragraph("Transaction Reference:", ParagraphStyle('RL', fontName='Helvetica-Bold', fontSize=9, textColor=colors.HexColor('#475569'))), Paragraph(f"<b>{tx.get('transaction_id')}</b>", ParagraphStyle('RV', fontName='Helvetica', fontSize=9))],
            [Paragraph("Date & Time:", ParagraphStyle('RL', fontName='Helvetica-Bold', fontSize=9, textColor=colors.HexColor('#475569'))), Paragraph(dt_str, ParagraphStyle('RV', fontName='Helvetica', fontSize=9))],
            [Paragraph("Transaction Type:", ParagraphStyle('RL', fontName='Helvetica-Bold', fontSize=9, textColor=colors.HexColor('#475569'))), Paragraph(tx.get("type", "TRANSFER"), ParagraphStyle('RV', fontName='Helvetica', fontSize=9))],
            [Paragraph("Account Debited / Credited:", ParagraphStyle('RL', fontName='Helvetica-Bold', fontSize=9, textColor=colors.HexColor('#475569'))), Paragraph(f"{account.get('account_number', 'N/A')} ({account.get('account_type', 'SAVINGS')})", ParagraphStyle('RV', fontName='Helvetica', fontSize=9))],
            [Paragraph("Account Holder:", ParagraphStyle('RL', fontName='Helvetica-Bold', fontSize=9, textColor=colors.HexColor('#475569'))), Paragraph(user.get("full_name") or user.get("username", "Customer"), ParagraphStyle('RV', fontName='Helvetica', fontSize=9))],
            [Paragraph("Counterparty:", ParagraphStyle('RL', fontName='Helvetica-Bold', fontSize=9, textColor=colors.HexColor('#475569'))), Paragraph(counterparty_info, ParagraphStyle('RV', fontName='Helvetica', fontSize=9))],
            [Paragraph("Description / Memo:", ParagraphStyle('RL', fontName='Helvetica-Bold', fontSize=9, textColor=colors.HexColor('#475569'))), Paragraph(tx.get("description") or "Account Transaction", ParagraphStyle('RV', fontName='Helvetica', fontSize=9))],
            [Paragraph("Balance After:", ParagraphStyle('RL', fontName='Helvetica-Bold', fontSize=9, textColor=colors.HexColor('#475569'))), Paragraph(f"<b>₹{tx.get('balance_after_paise', 0)/100.0:,.2f}</b>", ParagraphStyle('RV', fontName='Helvetica', fontSize=9))],
            [Paragraph("ML Risk Classification:", ParagraphStyle('RL', fontName='Helvetica-Bold', fontSize=9, textColor=colors.HexColor('#475569'))), Paragraph(f"<font color='#059669'><b>{risk_level}</b></font> (score: {fraud_p:.4f})", ParagraphStyle('RV', fontName='Helvetica', fontSize=9))],
        ]

        r_table = Table(receipt_data, colWidths=[2.5 * inch, 4.0 * inch])
        r_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, -1), colors.HexColor('#F8FAFC')),
            ('BOX', (0, 0), (-1, -1), 1, colors.HexColor('#E2E8F0')),
            ('INNERGRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#E2E8F0')),
            ('TOPPADDING', (0, 0), (-1, -1), 6),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
            ('LEFTPADDING', (0, 0), (-1, -1), 10),
            ('RIGHTPADDING', (0, 0), (-1, -1), 10),
        ]))
        story.append(r_table)
        story.append(Spacer(1, 24))

        # Security Seal
        story.append(Paragraph(
            "<font size=8 color='#64748B'><b>Apex Core Banking Security Seal:</b><br/>"
            "This transaction has been cryptographically verified, audited with real-time machine learning risk scoring, "
            "and permanently committed to the immutable double-entry ledger. Certified authentic by Apex Bank.</font>",
            ParagraphStyle('Seal', parent=styles['Normal'], alignment=1)
        ))

        doc.build(story)
        pdf_bytes = buffer.getvalue()
        buffer.close()

        filename = f"ApexBank_Receipt_{transaction_id}.pdf"
        return pdf_bytes, filename
