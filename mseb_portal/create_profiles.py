"""
create_profiles.py — MSETCL Organizational Fixture
====================================================

Creates a realistic 5-level reporting chain, two maintenance projects,
and six field tasks so the dashboard is populated out-of-the-box.

Reporting chain
───────────────
  SE_Patil  ←  EE_Kulkarni  ←  AEE_Bhosale  ←  AE_Deshmukh  ←  JE_Jagtap

Credential summary (all users share the same default password)
───────────────────────────────────────────────────────────────
  Username        Designation  Employee ID     Department    Password
  SE_Patil        SE           MSETCL-10001    Transmission  MSEB@2026
  EE_Kulkarni     EE           MSETCL-10002    Testing       MSEB@2026
  AEE_Bhosale     AEE          MSETCL-10003    Maintenance   MSEB@2026
  AE_Deshmukh     AE           MSETCL-10004    Operations    MSEB@2026
  JE_Jagtap       JE           MSETCL-10005    Maintenance   MSEB@2026

Usage (from the directory containing manage.py)
────────────────────────────────────────────────
  python manage.py shell < create_profiles.py

  # or inside an already-open shell session
  exec(open('create_profiles.py').read())

  # or as a standalone script
  python create_profiles.py

The script is fully idempotent — safe to run multiple times.
"""

import os
import sys
from datetime import date

# ── Django bootstrap ──────────────────────────────────────────────────────────
if not os.environ.get("DJANGO_SETTINGS_MODULE"):
    BASE_DIR = os.path.dirname(os.path.abspath(__file__))
    sys.path.insert(0, BASE_DIR)
    os.environ.setdefault("DJANGO_SETTINGS_MODULE", "mseb_portal.settings")
    import django
    django.setup()

from accounts.models import CustomUser
from tasks.models import Priority, Project, Status, Task

DEFAULT_PASSWORD = "MSEB@2026"

# ── helpers ───────────────────────────────────────────────────────────────────

def make_user(username, full_name, employee_id, designation, department):
    """Return an existing user or create a new one."""
    if CustomUser.objects.filter(username=username).exists():
        u = CustomUser.objects.get(username=username)
        print(f"  [SKIP]    {username:<16s} ({designation})  already exists")
        return u

    u = CustomUser.objects.create_user(
        username=username,
        email=f"{username.lower()}@msetcl.gov.in",
        employee_id=employee_id,
        password=DEFAULT_PASSWORD,
        full_name=full_name,
        designation=designation,
        department=department,
    )
    print(f"  [CREATED] {username:<16s} ({designation})  {full_name}")
    return u


def set_manager(subordinate, manager):
    """Assign reporting_manager if not already set correctly."""
    if subordinate.reporting_manager_id == manager.pk:
        print(f"  [SKIP]    {subordinate.username}  →  {manager.username}  already linked")
        return
    subordinate.reporting_manager = manager
    subordinate.save(update_fields=["reporting_manager"])
    print(f"  SET       {subordinate.username:<16s} →  reports to  →  {manager.username}")


def make_project(title, description, department, start_date, end_date, created_by):
    """Return an existing project (by title) or create a new one."""
    proj, created = Project.objects.get_or_create(
        title=title,
        defaults=dict(
            description=description,
            department=department,
            start_date=start_date,
            end_date=end_date,
            created_by=created_by,
        ),
    )
    tag = "CREATED" if created else "SKIP   "
    print(f"  [{tag}] {title}")
    return proj


def make_task(title, description, project, priority, assigned_to, created_by, due_date=None):
    """Return an existing task (by title + project) or create a new one."""
    task, created = Task.objects.get_or_create(
        title=title,
        project=project,
        defaults=dict(
            description=description,
            priority=priority,
            status=Status.TODO,
            assigned_to=assigned_to,
            created_by=created_by,
            due_date=due_date,
        ),
    )
    tag = "CREATED" if created else "SKIP   "
    print(f"  [{tag}] [{priority:<6s}]  {title}")
    return task


# ══════════════════════════════════════════════════════════════════════════════
# 1.  User Profiles
# ══════════════════════════════════════════════════════════════════════════════

print("\n── 1. User Profiles ──────────────────────────────────────────────────")

se = make_user(
    username="SE_Patil",
    full_name="Rajendra Patil",
    employee_id="MSETCL-10001",
    designation="SE",
    department="Transmission",
)

ee = make_user(
    username="EE_Kulkarni",
    full_name="Meena Kulkarni",
    employee_id="MSETCL-10002",
    designation="EE",
    department="Testing",
)

aee = make_user(
    username="AEE_Bhosale",
    full_name="Suresh Bhosale",
    employee_id="MSETCL-10003",
    designation="AEE",
    department="Maintenance",
)

ae = make_user(
    username="AE_Deshmukh",
    full_name="Priya Deshmukh",
    employee_id="MSETCL-10004",
    designation="AE",
    department="Operations",
)

je = make_user(
    username="JE_Jagtap",
    full_name="Rahul Jagtap",
    employee_id="MSETCL-10005",
    designation="JE",
    department="Maintenance",
)

# ══════════════════════════════════════════════════════════════════════════════
# 2.  Reporting Hierarchy
#     JE_Jagtap → AE_Deshmukh → AEE_Bhosale → EE_Kulkarni → SE_Patil
# ══════════════════════════════════════════════════════════════════════════════

print("\n── 2. Reporting Hierarchy ────────────────────────────────────────────")

set_manager(je,  ae)
set_manager(ae,  aee)
set_manager(aee, ee)
set_manager(ee,  se)

# ══════════════════════════════════════════════════════════════════════════════
# 3.  Projects  (both owned by AE_Deshmukh, who creates tasks for her JE)
# ══════════════════════════════════════════════════════════════════════════════

print("\n── 3. Projects ───────────────────────────────────────────────────────")

proj_feeder = make_project(
    title="33kV Feeder Maintenance — MIDC Hinjawadi",
    description=(
        "Scheduled preventive maintenance of the 33 kV underground and overhead "
        "feeder network serving the MIDC Hinjawadi industrial area. Scope includes "
        "transformer oil BDV testing, line patrolling, cable trench inspection, "
        "and circuit breaker functional checks to prevent unscheduled outages "
        "during the peak production season (April–June)."
    ),
    department="Maintenance",
    start_date=date(2026, 4, 1),
    end_date=date(2026, 6, 30),
    created_by=ae,
)

proj_substation = make_project(
    title="Annual Maintenance — Wakad RSS 110/33 kV",
    description=(
        "Full annual shutdown maintenance of the Wakad Receiving Sub-Station "
        "(110/33 kV, 2×50 MVA). Work covers CT/PT testing, protection relay "
        "calibration, insulator cleaning across all bays, earth-mat resistance "
        "verification, and mandatory CERC/STOA compliance documentation."
    ),
    department="Testing",
    start_date=date(2026, 3, 20),
    end_date=date(2026, 8, 31),
    created_by=ae,
)

# ══════════════════════════════════════════════════════════════════════════════
# 4.  Tasks  (all assigned to JE_Jagtap, created by AE_Deshmukh)
# ══════════════════════════════════════════════════════════════════════════════

print("\n── 4. Tasks ──────────────────────────────────────────────────────────")

# ── Project 1 : 33kV Feeder Maintenance ───────────────────────────────────────

make_task(
    title="Transformer Oil BDV Testing",
    description=(
        "Collect oil samples from both the 1,600 kVA distribution transformers "
        "on Feeder F-3 (MIDC Gate 2) and perform Breakdown Voltage (BDV) testing "
        "as per IS 335. Minimum acceptable BDV is 50 kV. If below threshold, "
        "arrange hot-oil filtering and re-test. Submit the oil test certificate "
        "to AE_Deshmukh within 24 hours of sampling."
    ),
    project=proj_feeder,
    priority=Priority.URGENT,
    assigned_to=je,
    created_by=ae,
    due_date=date(2026, 4, 8),
)

make_task(
    title="33kV Overhead Line Patrolling",
    description=(
        "Conduct foot patrol of the entire 33 kV overhead line from Hinjawadi "
        "Junction to MIDC Sub-station (approx. 4.2 km). Record GPS coordinates "
        "of any damaged insulators, broken stay wires, encroachments, or "
        "inadequate ground clearance. Photograph all defects and file the "
        "patrol report in the O&M register by end of shift."
    ),
    project=proj_feeder,
    priority=Priority.MEDIUM,
    assigned_to=je,
    created_by=ae,
    due_date=date(2026, 4, 22),
)

make_task(
    title="Circuit Breaker Trip Coil Test",
    description=(
        "Test the trip coil resistance and minimum operating voltage of the "
        "33 kV SF6 circuit breakers (CB-1 and CB-2) at MIDC sub-station. "
        "Verify auxiliary contact travel, coil resistance (expected 20–30 Ω), "
        "and spring-charging motor current. Record results on the CB maintenance "
        "card and flag any breaker that fails the minimum voltage test."
    ),
    project=proj_feeder,
    priority=Priority.HIGH,
    assigned_to=je,
    created_by=ae,
    due_date=date(2026, 4, 18),
)

# ── Project 2 : Annual Maintenance — Wakad RSS ────────────────────────────────

make_task(
    title="CT/PT Ratio & Polarity Verification",
    description=(
        "Perform ratio and polarity tests on all current transformers (CTs) and "
        "potential transformers (PTs) installed in the 110 kV and 33 kV bays of "
        "Wakad RSS using a CT/PT analyser. Compare measured ratios against the "
        "nameplate values. Any ratio error > 0.5% or incorrect polarity must be "
        "reported immediately to AE_Deshmukh and logged in the test register."
    ),
    project=proj_substation,
    priority=Priority.HIGH,
    assigned_to=je,
    created_by=ae,
    due_date=date(2026, 4, 12),
)

make_task(
    title="Insulator Disc Cleaning — 110kV Bays",
    description=(
        "Clean all porcelain disc insulators in the 110 kV incoming and bus-coupler "
        "bays using dry / semi-dry cleaning method (station supply isolated). Check "
        "for cracked or punctured discs using a disc tester. Replace defective discs "
        "as per the spare inventory. Update the insulator condition register after "
        "each bay is completed."
    ),
    project=proj_substation,
    priority=Priority.LOW,
    assigned_to=je,
    created_by=ae,
    due_date=date(2026, 5, 10),
)

make_task(
    title="Earth Mat Resistance Measurement",
    description=(
        "Measure the overall earth mat resistance at Wakad RSS using the fall-of-"
        "potential method (Megger DET4TC2 or equivalent). The maximum permissible "
        "resistance as per IS 3043 is 1 Ω. Also measure step and touch voltages at "
        "five locations within the switchyard. If any reading exceeds the limit, "
        "add supplementary earth rods and re-test before raising the clearance."
    ),
    project=proj_substation,
    priority=Priority.MEDIUM,
    assigned_to=je,
    created_by=ae,
    due_date=date(2026, 4, 28),
)

# ══════════════════════════════════════════════════════════════════════════════
# 5.  Summary
# ══════════════════════════════════════════════════════════════════════════════

print("\n── Summary ───────────────────────────────────────────────────────────")
print(f"   Total users    : {CustomUser.objects.count():>3}")
print(f"   Total projects : {Project.objects.count():>3}")
print(f"   Total tasks    : {Task.objects.count():>3}")
print("──────────────────────────────────────────────────────────────────────")
print(f"   Default password  :  {DEFAULT_PASSWORD}")
print("──────────────────────────────────────────────────────────────────────")
print("   Visit http://localhost:5173  and log in as any of the above users.")
print("──────────────────────────────────────────────────────────────────────\n")
