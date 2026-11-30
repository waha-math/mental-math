#!/usr/bin/env python3
"""البحث الحر للكبير بلا قرار بداية، على المنهج كاملًا (قرار الأب، 29 نوفمبر: «نبدأ من الصفر»، والتطبيق يحدد المستوى).

    python3 tests/test_free_search.py <ملف الخريطة>

طفل محاكى يتقن أول k مهارة من نطاق الكبيرين بترتيب الخريطة، ولا يعرف ما بعدها، ويخطئ أحيانًا فيما يتقنه (Child: 95%).
المتوقع من القاعدة (4.1) قبل التشغيل، لكل k ولبذرتين:
  1. أول درس يُفتح لمهارة على حدّ ما يعرفه: لا يعرفها، ومتطلباتها في النطاق كلها مما يعرفه.
  2. لا تُعفى مهارة لا يعرفها (اجتياز بوابتها أو افتراضها).
  3. البوابات قبل أول درس 8 على الأكثر: بحث ثنائي في نطاق من 142 مهارة يكفيه نحو log2(142).
"""
import json
import os
import random
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, ROOT)
import engine_sim as ES  # noqa: E402  (يقرأ الخريطة من sys.argv[1])
import placement_sim as old  # noqa: E402
from transition_engine import Engine  # noqa: E402
from scheduler import Scheduler  # noqa: E402

IDS, PRE = ES.NET
SCOPE = set(json.loads(subprocess.run(
    ['node', '--input-type=module', '-e',
     "const {PROFILES}=await import('./app/ui/config.mjs');console.log(JSON.stringify(PROFILES.older1.scope))"],
    cwd=ROOT, capture_output=True, text=True, check=True).stdout))
ORDER = [s for s in IDS if s in SCOPE]


def run(k, seed):
    know = {s: 'full' for s in ORDER[:k]}
    random.seed(seed)
    child = old.Child(know)
    answer = lambda item, want: 'correct' if want['activity'] == 'ready' else \
        {True: 'correct', False: 'wrong', None: 'help'}[child.item(item['skill'], want['type'])]
    e = Engine(ES.NET, group='older')
    sc = Scheduler(e, ES.TYPES, ES.abstract_source, answer, group='older', start=None, scope=SCOPE)
    first, gates, send = [], [0], sc.send

    def watch(p):
        r = send(p)
        if r['ok'] and not first:
            gates[0] += p['type'] == 'gate_result'
            if p['type'] == 'open_lesson':
                first.append(p['skill'])
        return r
    sc.send = watch
    sc.run()
    st = e.derive()
    frontier = {s for s in ORDER if s not in know and all(p in know or p not in SCOPE for p in PRE[s])}
    wrong = [s for s in ORDER if st[s] in ('exempt', 'assumed') and s not in know]
    return (first[0] if first else None), frontier, gates[0], wrong


print('=== البحث الحر للكبير على المنهج كاملًا (%d مهارة)' % len(ORDER))
results = []
for k in (0, 5, 12, 20, 27, 35, 45, 55, 70, 85, 100, 119):
    for seed in (0, 1):
        f, frontier, g, wrong = run(k, seed)
        ok = f in frontier and not wrong and g <= 8
        results.append(ok)
        print('  %s  يتقن %3d: أول درس %s، و%d بوابات قبله%s' % ('نجح' if ok else 'أخفق', k, f, g,
                                                              '' if not wrong else '، وأُعفي ما لا يعرفه: %s' % wrong))
print('نجحت الاختبارات كلها: %d' % len(results) if all(results) else
      'النتيجة: نجح %d من %d' % (results.count(True), len(results)))
sys.exit(0 if all(results) else 1)
