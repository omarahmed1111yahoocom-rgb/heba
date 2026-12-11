"""One source of truth for the challenge stickers.
Generates web/achievements.js (the app) and seed.sql (the database), so both always agree."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]  # the repo (this file lives in server/)

CATS = [
    ("water", "💧 Water"),
    ("meals", "🍽️ Meals"),
    ("prayers", "🤲 Prayers"),
    ("mood", "💭 Feelings"),
    ("care", "🌟 Self-care & perfect days"),
    ("together", "🐝 Days together"),
]
# (kind, cat, shape, line1, line2, title, description, metric, target, unit)
A = []
def add(*row): A.append(row)

# 💧 water
for n, shape, l1, l2 in [(1, "chick", "أول ٢ لتر!", "يا كتكوتة"), (3, "drop", "٣ أيام مية", "يا بنوتي"), (7, "bottle", "أسبوع مية", "يا فراولتي"),
                         (14, "cloud", "١٤ يوم مية", "إنتي جامدة"), (30, "rainbow", "شهر مية!", "يا بطلة"), (60, "gem", "٦٠ يوم مية", "يا ألماظة"),
                         (100, "trophy", "١٠٠ يوم مية", "أسطورة")]:
    add(f"ach-water-days-{n}", "water", shape, l1, l2, "First water goal" if n == 1 else f"Water goal × {n}",
        "Reach your water goal for the first time" if n == 1 else f"Reach your water goal on {n} days", "water_days", n, "days")
for n, shape, l1, l2 in [(3, "duck", "٣ ورا بعض", "يا بطتي"), (5, "star", "٥ ورا بعض", "شطورة"), (7, "bee", "أسبوع كامل", "نحلتي"),
                         (14, "medal", "أسبوعين!", "مكملة يا بطلة"), (21, "gem", "٢١ يوم", "مفيش زيك"), (30, "crown", "شهر ورا بعض", "ملكة المية")]:
    add(f"ach-water-streak-{n}", "water", shape, l1, l2, f"{n}-day water streak", f"Reach your water goal {n} days in a row", "water_streak", n, "in a row")
for n, shape, l1, l2 in [(10, "bottle", "١٠ لتر", "يا مزتي"), (25, "drop", "٢٥ لتر", "بحر يا قمر"), (50, "cloud", "٥٠ لتر", "سحابة حلوة"),
                         (100, "rainbow", "١٠٠ لتر!", "قوس قزح"), (250, "sun", "٢٥٠ لتر", "نهر النيل"), (500, "trophy", "٥٠٠ لتر", "محيط يا بطاطتي")]:
    add(f"ach-water-total-{n}", "water", shape, l1, l2, f"{n} liters", f"Drink {n} liters in total", "water_liters", n, "L")
add("ach-water-early-3", "water", "sun", "صباح المية", "٣ أيام بدري", "Early sips", "Drink water before 10 AM on 3 days", "early_days", 3, "days")
add("ach-water-early-10", "water", "bunny", "أرنوبة بدري", "١٠ أيام", "Early bunny", "Drink water before 10 AM on 10 days", "early_days", 10, "days")
add("ach-water-sips-8", "water", "drop", "٨ شربات", "في يوم واحد", "Little sips", "Log water 8 times in one day", "max_drinks", 8, "times")
add("ach-water-bottles-4", "water", "bottle", "٤ إزايز", "يا جامدة", "Four full bottles", "Log 4 full bottles in one day", "max_bottles", 4, "bottles")

# 🍽️ meals
for n, shape, l1, l2 in [(1, "strawberry", "٣ وجبات", "بالهنا يا فراولتي"), (3, "cupcake", "٣ أيام أكل", "بالشفا"), (7, "heart", "أسبوع أكل", "حلو كده"),
                         (14, "cupcake", "١٤ يوم أكل", "صحتك بالدنيا"), (30, "crown", "شهر أكل!", "ملكة الأكل")]:
    add(f"ach-meals-days-{n}", "meals", shape, l1, l2, "All three meals" if n == 1 else f"All meals × {n}",
        "Eat breakfast, lunch and dinner in one day" if n == 1 else f"Eat all 3 meals on {n} days", "meal_days", n, "days")
add("ach-meals-streak-3", "meals", "strawberry", "٣ ورا بعض", "أكلتي كويس", "3 good days in a row", "Eat all 3 meals 3 days in a row", "meal_streak", 3, "in a row")
add("ach-meals-streak-7", "meals", "medal", "أسبوع شبعانة", "برافو عليكي", "A full week", "Eat all 3 meals 7 days in a row", "meal_streak", 7, "in a row")
add("ach-meals-breakfast-5", "meals", "sun", "فطار ٥ أيام", "صباح الفل", "Breakfast person", "Eat breakfast on 5 days", "breakfast_days", 5, "days")
add("ach-meals-breakfast-15", "meals", "chick", "ملكة الفطار", "يا كتكوتة", "Breakfast queen", "Eat breakfast on 15 days", "breakfast_days", 15, "days")
add("ach-meals-told-10", "meals", "letter", "١٠ وجبات", "حكيتيلي أكلك", "Tell me what you ate", "Write what you ate 10 times", "described", 10, "meals")
add("ach-meals-told-50", "meals", "letter", "٥٠ حكاية أكل", "بحب أعرف", "Food storyteller", "Write what you ate 50 times", "described", 50, "meals")
for n, shape, l1, l2 in [(25, "cupcake", "٢٥ وجبة", "بالهنا"), (100, "honeypot", "١٠٠ وجبة", "يا عسل"), (300, "trophy", "٣٠٠ وجبة", "بطلة الأكل")]:
    add(f"ach-meals-total-{n}", "meals", shape, l1, l2, f"{n} meals", f"Log {n} meals in total", "meals_total", n, "meals")

# 🤲 prayers (kinds start with "prayers-" so Omar's page hides them on her break days)
for n, shape, l1, l2 in [(1, "moon", "٥ صلوات", "تقبل الله"), (3, "badge", "٣ أيام صلاة", "ربنا يتقبل"), (7, "moon", "أسبوع صلاة", "يا رب دايماً"),
                         (15, "lantern", "١٥ يوم صلاة", "نوّرتي"), (30, "star", "شهر صلاة", "ربنا يثبتك"), (60, "crown", "٦٠ يوم صلاة", "الله يباركلك")]:
    add(f"prayers-ach-days-{n}", "prayers", shape, l1, l2, "All five prayers" if n == 1 else f"All 5 prayers × {n}",
        "Pray all 5 in one day" if n == 1 else f"Pray all 5 on {n} days", "prayer_days", n, "days")
for n, shape, l1, l2 in [(3, "sun", "الفجر ٣ مرات", "صباح النور"), (10, "moon", "الفجر ١٠ مرات", "بطلة الفجر"), (30, "lantern", "شهر فجر", "ربنا يحفظك")]:
    add(f"prayers-ach-fajr-{n}", "prayers", shape, l1, l2, f"Fajr × {n}", f"Pray Fajr {n} times", "fajr_days", n, "times")
for n, shape, l1, l2 in [(50, "badge", "٥٠ صلاة", "تقبل الله"), (150, "star", "١٥٠ صلاة", "ما شاء الله"), (500, "trophy", "٥٠٠ صلاة", "ما شاء الله")]:
    add(f"prayers-ach-total-{n}", "prayers", shape, l1, l2, f"{n} prayers", f"Log {n} prayers in total", "prayers_total", n, "prayers")

# 💭 feelings
add("ach-mood-days-1", "mood", "cloud", "حكيتيلي", "إحساسك يهمني", "First check-in", "Tell the app how you feel", "mood_days", 1, "days")
add("ach-mood-days-7", "mood", "butterfly", "٧ أيام", "قلبك يهمني", "Feelings × 7", "Check in how you feel on 7 days", "mood_days", 7, "days")
add("ach-mood-days-30", "mood", "heart", "شهر مشاعر", "أنا جنبك", "Feelings × 30", "Check in how you feel on 30 days", "mood_days", 30, "days")
add("ach-mood-streak-7", "mood", "rainbow", "٧ ورا بعض", "أنا معاكي", "A week of check-ins", "Check in how you feel 7 days in a row", "mood_streak", 7, "in a row")

# 🌟 self-care + perfect days
for n, shape, l1, l2 in [(1, "flower", "يوم حلو", "اهتميتي بنفسك"), (5, "butterfly", "٥ أيام حلوة", "يا قمري"), (15, "flower", "١٥ يوم حلو", "فخور بيكي")]:
    add(f"ach-care-days-{n}", "care", shape, l1, l2, "Self-care day" if n == 1 else f"Self-care × {n}",
        ("Water goal + all 3 meals in one day" if n == 1 else f"Water goal + all 3 meals on {n} days"), "selfcare_days", n, "days")
for n, shape, l1, l2 in [(1, "honeypot", "يوم كامل!", "يا عسل"), (3, "crown", "٣ أيام كاملة", "يا ملكة"), (7, "trophy", "٧ أيام كاملة", "مفيش زيك"),
                         (14, "gem", "١٤ يوم كامل", "ألماظة"), (30, "rainbow", "شهر كامل!!", "أسطورة")]:
    add(f"ach-perfect-days-{n}", "care", shape, l1, l2, "Perfect day" if n == 1 else f"Perfect days × {n}",
        ("Water goal + all 3 meals + all 5 prayers in one day" if n == 1 else f"Have {n} perfect days"), "perfect_days", n, "days")
add("ach-perfect-streak-7", "care", "crown", "أسبوع مثالي", "ملكة الملكات", "Perfect week", "7 perfect days in a row", "perfect_streak", 7, "in a row")

# 🐝 days together
for n, shape, l1, l2 in [(3, "potato", "٣ أيام سوا", "يا بطاطتي"), (7, "chick", "أسبوع سوا", "يا كتكوتة"), (14, "duck", "أسبوعين سوا", "يا بطتي"),
                         (30, "bunny", "شهر سوا", "يا أرنوبة"), (60, "strawberry", "٦٠ يوم سوا", "يا فراولتي"), (100, "honeypot", "١٠٠ يوم سوا", "يا عسل"),
                         (200, "flower", "٢٠٠ يوم سوا", "يا وردتي"), (365, "crown", "سنة سوا!", "بحبك")]:
    add(f"ach-days-{n}", "together", shape, l1, l2, f"{n} days together" if n != 365 else "A whole year together",
        f"Use the app on {n} different days", "used_days", n, "days")

assert len({a[0] for a in A}) == len(A), "duplicate kinds"
print(len(A), "challenges")

items = [dict(zip(["kind", "cat", "shape", "line1", "line2", "title", "desc", "metric", "target", "unit"], a)) for a in A]
js = f"""/* Bumble Bee 🐝 challenge stickers (generated from catalog.py, do not edit by hand).
   The database awards them (public.award_achievements) and counts progress (public.heba_progress);
   Omar can rewrite the words from his page, so the database copy of line1/line2 is the live one. */
(function () {{
  "use strict";
  const CATS = {json.dumps([{"id": c, "label": l} for c, l in CATS], ensure_ascii=False)};
  const LIST = {json.dumps(items, ensure_ascii=False, indent=0)};

  const byKind = Object.fromEntries(LIST.map((a) => [a.kind, a]));
  window.BBAchievements = {{ CATS, LIST, byKind }};
}})();
"""
open(ROOT / "achievements.js", "w").write(js)

q = lambda s: "'" + str(s).replace("'", "''") + "'"
rows = ",\n".join(f"  ({q(a['kind'])}, {q(a['cat'])}, {i}, {q(a['shape'])}, {q(a['line1'])}, {q(a['line2'])}, {q(a['metric'])}, {a['target']})" for i, a in enumerate(items))
seed = f"""insert into public.achievements (kind, cat, sort, shape, line1, line2, metric, target) values
{rows}
on conflict (kind) do update set cat = excluded.cat, sort = excluded.sort, shape = excluded.shape,
  metric = excluded.metric, target = excluded.target;  -- never overwrite words Omar rewrote
"""
open(ROOT / "server/supabase/seed_achievements.sql", "w").write(seed)
shapes = sorted({a["shape"] for a in items})
print("shapes used:", shapes)
