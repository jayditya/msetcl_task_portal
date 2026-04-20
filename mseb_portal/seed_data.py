"""
seed_data.py — MSETCL Task Portal development fixture
======================================================

Usage (from the directory that contains manage.py):

    # Option A — pipe directly into the shell
    python manage.py shell < seed_data.py

    # Option B — exec inside an open shell session
    exec(open('seed_data.py').read())

    # Option C — run as a standalone script (sets up Django itself)
    python seed_data.py

The script is fully idempotent: running it a second time will skip
records that already exist and print a [SKIP] notice instead.
"""

import os
import sys
from datetime import date

# ── Django bootstrap ──────────────────────────────────────────────────────────
# This block is a no-op when the script is exec()'d inside manage.py shell
# because Django is already configured there.
if not os.environ.get("DJANGO_SETTINGS_MODULE"):
    # Locate manage.py's directory and put it on sys.path
    BASE_DIR = os.path.dirname(os.path.abspath(__file__))
    sys.path.insert(0, BASE_DIR)
    os.environ.setdefault("DJANGO_SETTINGS_MODULE", "mseb_portal.settings")
    import django
    django.setup()

from accounts.models import CustomUser
from tasks.models import Priority, Project, Status, Task

# ── helpers ───────────────────────────────────────────────────────────────────

def make_user(username, full_name, employee_id, designation, department, password="Test@1234"):
    """Create a CustomUser or return the existing one."""
    if CustomUser.objects.filter(username=username).exists():
        user = CustomUser.objects.get(username=username)
        print(f"  [SKIP]    {username:15s}  ({designation})  — already exists")
        return user

    user = CustomUser.objects.create_user(
        username=username,
        email=f"{username.lower()}@msetcl.gov.in",
        employee_id=employee_id,
        password=password,
        full_name=full_name,
        designation=designation,
        department=department,
    )
    print(f"  [CREATED] {username:15s}  ({designation})  — {full_name}")
    return user


def make_project(title, description, department, start_date, end_date, created_by):
    """Create a Project or return the existing one (matched by title)."""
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
    """Create a Task or return the existing one (matched by title + project)."""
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
    print(f"  [{tag}] [{priority:6s}]  {title}")
    return task


# ══════════════════════════════════════════════════════════════════════════════
# 1.  Officers
# ══════════════════════════════════════════════════════════════════════════════

print("\n── 1. Officers ───────────────────────────────────────────────────────")

se = make_user(
    username="SE_Pune",
    full_name="Vikram Desai",
    employee_id="MSETCL-00001",
    designation="SE",
    department="Electrical",
)

ee = make_user(
    username="EE_Kothrud",
    full_name="Anand Marathe",
    employee_id="MSETCL-00002",
    designation="EE",
    department="Electrical",
)

ae = make_user(
    username="AE_Baner",
    full_name="Supriya Jadhav",
    employee_id="MSETCL-00003",
    designation="AE",
    department="Electrical",
)

je = make_user(
    username="JE_Field",
    full_name="Rohit Shinde",
    employee_id="MSETCL-00004",
    designation="JE",
    department="Electrical",
)

# ══════════════════════════════════════════════════════════════════════════════
# 2.  Reporting hierarchy
#     JE_Field  →  AE_Baner  →  EE_Kothrud
# ══════════════════════════════════════════════════════════════════════════════

print("\n── 2. Reporting Hierarchy ────────────────────────────────────────────")

if ae.reporting_manager_id != ee.pk:
    ae.reporting_manager = ee
    ae.save(update_fields=["reporting_manager"])
    print(f"  SET   AE_Baner  →  reports to  →  EE_Kothrud")
else:
    print(f"  [SKIP] AE_Baner → EE_Kothrud  already set")

if je.reporting_manager_id != ae.pk:
    je.reporting_manager = ae
    je.save(update_fields=["reporting_manager"])
    print(f"  SET   JE_Field  →  reports to  →  AE_Baner")
else:
    print(f"  [SKIP] JE_Field → AE_Baner  already set")

# ══════════════════════════════════════════════════════════════════════════════
# 3.  Projects  (created by EE_Kothrud)
# ══════════════════════════════════════════════════════════════════════════════

print("\n── 3. Projects ───────────────────────────────────────────────────────")

proj_monsoon = make_project(
    title="Monsoon Preparedness 2026",
    description=(
        "Annual pre-monsoon inspection and maintenance drive across all substations "
        "and overhead lines in the Pune division. Covers vegetation clearance, "
        "insulator cleaning, earth-pit resistance checks, and transformer oil "
        "filtering to ensure uninterrupted power supply during the June–September "
        "rainy season."
    ),
    department="Electrical",
    start_date=date(2026, 4, 1),
    end_date=date(2026, 5, 31),
    created_by=ee,
)

proj_substation = make_project(
    title="Substation Capacity Enhancement - Pashan",
    description=(
        "Capacity upgrade of the 110/33 kV Pashan substation including installation "
        "of a second power transformer, upgrading numerical protection relays on "
        "Panel 3 & 4, updating single-line diagrams, and commissioning additional "
        "bay equipment to meet rising load demand in the Baner–Balewadi corridor."
    ),
    department="Electrical",
    start_date=date(2026, 3, 15),
    end_date=date(2026, 9, 30),
    created_by=ee,
)

# ══════════════════════════════════════════════════════════════════════════════
# 4.  Tasks  (assigned to JE_Field, created by EE_Kothrud)
# ══════════════════════════════════════════════════════════════════════════════

print("\n── 4. Tasks ──────────────────────────────────────────────────────────")

# ── Monsoon Preparedness 2026 ─────────────────────────────────────────────────

make_task(
    title="Oil Filtering - Transformer T2",
    description=(
        "Carry out hot-oil filtering on the 40 MVA Power Transformer T2 at Pashan "
        "substation. Record BDV (Breakdown Voltage) readings before and after the "
        "process. Target BDV ≥ 60 kV as per IS 335. Submit the oil test lab report "
        "to EE_Kothrud upon completion."
    ),
    project=proj_monsoon,
    priority=Priority.URGENT,
    assigned_to=je,
    created_by=ee,
    due_date=date(2026, 4, 10),
)

make_task(
    title="Tree Trimming near 220kV Line",
    description=(
        "Coordinate with the contractor for vegetation clearance along the 220 kV "
        "Shivajinagar–Pashan transmission line corridor. Ensure a minimum vertical "
        "ground clearance of 6.1 m is maintained at all spans. Photograph before "
        "and after clearance, and log GPS coordinates of all trimming locations."
    ),
    project=proj_monsoon,
    priority=Priority.MEDIUM,
    assigned_to=je,
    created_by=ee,
    due_date=date(2026, 4, 25),
)

make_task(
    title="Earth Pit Resistance Measurement",
    description=(
        "Measure earth-pit resistance at all 12 earth electrodes within Pashan "
        "substation using a digital earth tester (Megger DET4TC2 or equivalent). "
        "Any reading exceeding 1 Ω must be flagged immediately to AE_Baner. "
        "Record all measurements in the station earthing register."
    ),
    project=proj_monsoon,
    priority=Priority.MEDIUM,
    assigned_to=je,
    created_by=ee,
    due_date=date(2026, 4, 20),
)

# ── Substation Capacity Enhancement - Pashan ─────────────────────────────────

make_task(
    title="Battery Bank Voltage Check",
    description=(
        "Inspect and measure individual cell voltages of the 110 V DC battery bank "
        "in the Pashan substation control room. Replace any cell with terminal "
        "voltage below 1.75 V. Record the float-charge current and electrolyte "
        "specific gravity, and update the battery maintenance register."
    ),
    project=proj_substation,
    priority=Priority.HIGH,
    assigned_to=je,
    created_by=ee,
    due_date=date(2026, 4, 15),
)

make_task(
    title="Relay Testing - Panel 4",
    description=(
        "Perform secondary injection testing on the numerical over-current and "
        "earth-fault relays installed in Panel 4 of Pashan substation. Verify "
        "pickup values, time-multiplier settings (TMS), and tripping contacts "
        "against the approved relay-coordination chart. Submit the relay test "
        "report with IDMT curves to AE_Baner."
    ),
    project=proj_substation,
    priority=Priority.HIGH,
    assigned_to=je,
    created_by=ee,
    due_date=date(2026, 5, 5),
)

make_task(
    title="Updating Single Line Diagram (SLD)",
    description=(
        "Revise the existing 110/33 kV Pashan substation SLD in AutoCAD to reflect "
        "the newly installed bay equipment and revised busbar arrangement. Both the "
        "updated DWG file and a stamped PDF must be submitted to the drawing "
        "register and shared with EE_Kothrud for review and approval."
    ),
    project=proj_substation,
    priority=Priority.LOW,
    assigned_to=je,
    created_by=ee,
    due_date=date(2026, 6, 30),
)

# ══════════════════════════════════════════════════════════════════════════════
# 5.  Summary
# ══════════════════════════════════════════════════════════════════════════════

print("\n── Seed Summary ──────────────────────────────────────────────────────")
print(f"   Users    : {CustomUser.objects.count():>3}")
print(f"   Projects : {Project.objects.count():>3}")
print(f"   Tasks    : {Task.objects.count():>3}")
print("──────────────────────────────────────────────────────────────────────")
print("   Login credentials for all seeded users:  password = Test@1234")
print("──────────────────────────────────────────────────────────────────────\n")
