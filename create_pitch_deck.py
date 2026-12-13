from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE

NAVY = RGBColor(0x0F, 0x17, 0x2A)
ROYAL_BLUE = RGBColor(0x14, 0x52, 0xDF)
LIGHT_BLUE = RGBColor(0xE2, 0xE8, 0xF0)
WHITE = RGBColor(0xFF, 0xFF, 0xFF)
DARK_TEXT = RGBColor(0x1E, 0x29, 0x3B)
MUTED_TEXT = RGBColor(0x64, 0x74, 0x8B)

prs = Presentation()
prs.slide_width = Inches(13.333)
prs.slide_height = Inches(7.5)
blank_layout = prs.slide_layouts[6]

def add_slide(title=None, subtitle=None):
    slide = prs.slides.add_slide(blank_layout)
    bg = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, 0, 0, prs.slide_width, prs.slide_height)
    bg.fill.solid()
    bg.fill.fore_color.rgb = WHITE
    bg.line.fill.background()
    accent = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, 0, 0, prs.slide_width, Inches(0.12))
    accent.fill.solid()
    accent.fill.fore_color.rgb = ROYAL_BLUE
    accent.line.fill.background()
    if title:
        tb = slide.shapes.add_textbox(Inches(0.5), Inches(0.35), Inches(12.3), Inches(0.8))
        tf = tb.text_frame
        tf.word_wrap = True
        p = tf.paragraphs[0]
        p.text = title
        p.font.size = Pt(32)
        p.font.bold = True
        p.font.color.rgb = NAVY
        p.font.name = "Segoe UI"
    if subtitle:
        tb = slide.shapes.add_textbox(Inches(0.5), Inches(1.05), Inches(12.3), Inches(0.5))
        tf = tb.text_frame
        tf.word_wrap = True
        p = tf.paragraphs[0]
        p.text = subtitle
        p.font.size = Pt(14)
        p.font.color.rgb = MUTED_TEXT
        p.font.name = "Segoe UI"
    return slide

def add_bullets(slide, items, left=Inches(0.5), top=Inches(1.6), width=Inches(12.3), height=Inches(5.0), font_size=16):
    tb = slide.shapes.add_textbox(left, top, width, height)
    tf = tb.text_frame
    tf.word_wrap = True
    first = True
    for item in items:
        if isinstance(item, tuple):
            text, level = item
        else:
            text, level = str(item), 0
        if first:
            p = tf.paragraphs[0]
            first = False
        else:
            p = tf.add_paragraph()
        p.text = text
        p.font.size = Pt(font_size)
        p.font.color.rgb = DARK_TEXT
        p.font.name = "Segoe UI"
        p.level = level
        p.space_after = Pt(10)
    return tf

# ============================
# SLIDE 1: Title
# ============================
slide = prs.slides.add_slide(blank_layout)
bg = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, 0, 0, prs.slide_width, prs.slide_height)
bg.fill.solid()
bg.fill.fore_color.rgb = NAVY
bg.line.fill.background()
accent = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, 0, 0, prs.slide_width, Inches(0.15))
accent.fill.solid()
accent.fill.fore_color.rgb = ROYAL_BLUE
accent.line.fill.background()

tb = slide.shapes.add_textbox(Inches(0.9), Inches(2.2), Inches(11.5), Inches(1.5))
tf = tb.text_frame
tf.word_wrap = True
p = tf.paragraphs[0]
p.text = "QSync"
p.font.size = Pt(60)
p.font.bold = True
p.font.color.rgb = WHITE
p.font.name = "Segoe UI"

tb = slide.shapes.add_textbox(Inches(0.9), Inches(3.1), Inches(11.5), Inches(0.8))
tf = tb.text_frame
tf.word_wrap = True
p = tf.paragraphs[0]
p.text = "Know the Wait Before You Go"
p.font.size = Pt(24)
p.font.color.rgb = RGBColor(0xBF, 0xD7, 0xFE)
p.font.name = "Segoe UI"

tb = slide.shapes.add_textbox(Inches(0.9), Inches(4.2), Inches(11.5), Inches(1.2))
tf = tb.text_frame
tf.word_wrap = True
p = tf.paragraphs[0]
p.text = "A Premium Queue Management System for Diagnostic Centres"
p.font.size = Pt(18)
p.font.color.rgb = RGBColor(0xD1, 0xD9, 0xE6)
p.font.name = "Segoe UI"

tb = slide.shapes.add_textbox(Inches(0.9), Inches(5.6), Inches(11.5), Inches(1.2))
tf = tb.text_frame
tf.word_wrap = True
p = tf.paragraphs[0]
p.text = "Built with Next.js 16 \u2022 Supabase \u2022 Tailwind CSS"
p.font.size = Pt(14)
p.font.color.rgb = RGBColor(0x94, 0xA3, 0xB8)
p.font.name = "Segoe UI"
p2 = tf.add_paragraph()
p2.text = "AppQuest 2.0 Submission \u2022 Not deployed to production \u2022 Demo ready for local evaluation"
p2.font.size = Pt(12)
p2.font.color.rgb = RGBColor(0x94, 0xA3, 0xB8)
p2.font.name = "Segoe UI"

# ============================
# SLIDE 2: Problem
# ============================
slide = add_slide("The Problem", "Long, uncertain waits at diagnostic centres in Dhaka")
add_bullets(slide, [
    "Patients arrive without knowing current wait times",
    "No visibility into queue position before reaching the counter",
    "Manual token management leads to confusion and crowding",
    "Patients cannot estimate how long they will wait",
    "Staff lack real-time visibility into queue load",
    "Result: Frustrated patients, crowded waiting areas, inefficient counters"
], font_size=16)

# ============================
# SLIDE 3: Solution
# ============================
slide = add_slide("Proposed Solution: QSync", "A premium queue flow loading screen and live queue management system")
add_bullets(slide, [
    "Walk-in queue token booking for diagnostic centres in Dhaka",
    "Real-time queue position tracking for patients",
    "Live queue visualization for administrative staff",
    "Ticket-based queue system (A-014, A-015, A-016, A-017)",
    "Smart queue management with counter-level control",
    "Built with Next.js 16, Tailwind CSS, and Supabase"
], font_size=16)

# ============================
# SLIDE 4: Target Users
# ============================
slide = add_slide("Target Users & Use Case", "Who benefits from QSync")
add_bullets(slide, [
    ("Patients: Walk-in customers who want to know their wait time before arriving or while waiting.", 0),
    ("Reception staff: Manage token issuance and see queue load.", 0),
    ("Counter operators: Call, serve, hold, skip, or recall tokens at the counter.", 0),
    ("Centre administrators: Oversee KPIs, counter status, and queue analytics.", 0),
    ("Use case: Patient books walk-in ticket A-014, tracks it live on their phone, and is notified when their turn approaches.", 1),
], font_size=16)

# ============================
# SLIDE 5: Customer Features
# ============================
slide = add_slide("Customer Features", "What patients can do with QSync")
add_bullets(slide, [
    "Sign up and sign in with email and password (Supabase Auth)",
    "Browse diagnostic centres by service, area, and live wait times",
    "Book walk-in tokens with idempotency protection (no double booking)",
    "Track live token status: waiting, called, serving, held, completed",
    "View estimated wait time and position in queue",
    "Cancel tokens (waiting, called, held) with idempotent cancellation",
    "Receive notifications: booking confirmations, 2-ahead reminders, token calls",
    "View booking history and active tokens"
], font_size=15)

# ============================
# SLIDE 6: Admin Features
# ============================
slide = add_slide("Organization & Admin Features", "What diagnostic centre staff can do")
add_bullets(slide, [
    "Admin sign in with organization ID, email, and password (role-based access)",
    "Admin dashboard with organization KPIs: waiting, in progress, completed, cancelled, online counters",
    "Queue management: call next, start serving, complete, hold, skip, recall per counter",
    "Per-counter queue view with waiting and held tokens",
    "Activity log of recent queue actions with service/counter/token context",
    "Organization-scoped data isolation via Row Level Security (RLS)",
    "Counter staff can only operate counters they are assigned to"
], font_size=15)

# ============================
# SLIDE 7: Queue Flow
# ============================
slide = add_slide("Live Queue & Booking Workflow", "How QSync works end to end")
add_bullets(slide, [
    "Patient browses diagnostic centres and selects a service with an open walk-in queue",
    "Patient books a walk-in token \u2014 atomic booking with idempotency key prevents duplicates",
    "System assigns ticket number (e.g., A-014) and queue position",
    "Patient tracks live status: waiting \u2192 called \u2192 serving \u2192 completed",
    "Counter operator calls next token, starts serving, marks complete",
    "Patient receives notifications: booking confirmed, 2-ahead reminder, token called",
    "Patient can cancel token if plans change (idempotent, preserves queue integrity)",
], font_size=15)

# ============================
# SLIDE 8: Architecture
# ============================
slide = add_slide("Technical Architecture", "Modern, secure, serverless stack")
add_bullets(slide, [
    "Frontend: Next.js 16 (App Router), React 19, Tailwind CSS",
    "Backend & Database: Supabase (PostgreSQL, Auth, Realtime)",
    "Authentication: Supabase Auth with email/password and email confirmation",
    "Database: Row Level Security (RLS) on all tables, row-level access policies",
    "Real-time: Supabase Realtime for live queue and notification updates",
    "Validation: Zod schemas for all input",
    "Server Actions: Server-side mutations for booking, cancellation, queue actions",
    "Queue math: Deterministic wait-time calculation (never AI-estimated)"
], font_size=15)

# ============================
# SLIDE 9: Security & Reliability + AppLink
# ============================
slide = add_slide("Security, Reliability & AppLink Integration", "Trust, correctness, and external integration")
add_bullets(slide, [
    ("Row Level Security (RLS) enabled on all public tables \u2014 no cross-user data access", 0),
    ("Counter staff can only operate counters they are assigned to", 1),
    ("Idempotency keys protect against duplicate token bookings", 1),
    ("Cancellation notifications emitted idempotently (WHERE NOT EXISTS guard)", 1),
    ("Token state machine enforced by database trigger (valid transitions only)", 1),
    ("", 0),
    ("AppLink Subscription Webhook (implemented code, not live-tested):", 0),
    ("POST /api/applink/subscription/notify endpoint implemented", 1),
    ("Validates AppLink credentials and payload schema", 1),
    ("SHA-256 fingerprint for idempotency", 1),
    ("Persists events to database with RLS", 1),
    ("NOT live-tested with AppLink. No credentials configured. Webhook URL not registered with AppLink Support.", 1),
], font_size=13)

# ============================
# SLIDE 10: Conclusion
# ============================
slide = add_slide("Conclusion", "Reducing wait uncertainty, one queue at a time")
add_bullets(slide, [
    "QSync delivers real-time queue visibility for diagnostic centres",
    "Full customer and admin workflows implemented and code-complete",
    "Built with modern, secure, serverless architecture (Next.js 16 + Supabase)",
    "AppLink subscription webhook implemented but not live-tested",
    "Ready for production deployment pending AppLink credentials and Supabase configuration",
    "Demo ready for local evaluation",
], font_size=15)

prs.save("C:\\Users\\HP\\OneDrive\\Desktop\\QSync\\submission\\QSync_Pitch_Deck.pptx")
print("Pitch deck saved successfully.")
print(f"Total slides: {len(prs.slides._sldIdLst)}")