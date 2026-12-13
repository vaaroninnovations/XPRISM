import json
from pathlib import Path

from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from lab.models import Assignment, Batch, College, Enrollment, Experiment, Role, User



class Command(BaseCommand):
    help = 'Load the experiment catalogue; optionally create the platform super admin and a demo college.'

    def add_arguments(self, p):
        p.add_argument('--admin-username')
        p.add_argument('--admin-password')
        p.add_argument('--admin-email', default='')
        p.add_argument('--demo-data', action='store_true', help='Create a demo college with staff, students, a batch and assignments')

    @transaction.atomic
    def handle(self, *a, **o):
        mods = json.loads((Path(__file__).resolve().parents[2] / 'modules.json').read_text(encoding='utf-8'))
        self.sync(mods)
        # A module dropped from the catalogue is hidden, not deleted, so students' attempts on it are kept.
        gone = Experiment.objects.exclude(slug__in=[m['slug'] for m in mods]).filter(is_active=True).update(is_active=False)
        if gone:
            self.stdout.write(f'{gone} experiment(s) no longer in the catalogue were deactivated.')
        self.stdout.write(self.style.SUCCESS(f'{len(mods)} experiments in catalogue.'))
        if o['admin_username']:
            u, created = User.objects.get_or_create(username=o['admin_username'], defaults={'email': o['admin_email']})
            u.role, u.is_superuser, u.email = Role.SUPERADMIN, True, o['admin_email'] or u.email
            if o['admin_password']:
                u.set_password(o['admin_password'])
            u.save()
            self.stdout.write(self.style.SUCCESS(f'Super admin "{u.username}" {"created" if created else "updated"}.'))
        if o['demo_data']:
            self.demo()

    @staticmethod
    def sync(mods):
        """Bring the Experiment rows in line with the catalogue.

        A row is found by its slug, or by a former slug listed under 'was', never by its number:
        numbers are reassigned when the catalogue is reordered, and matching on them would move
        assignments and attempts onto a different experiment. Rows whose number or slug must change,
        and dropped rows sitting on a number now wanted, are first parked on numbers and slugs no
        catalogue entry uses, so the unique constraints never see two rows on one value."""
        rows = {e.slug: e for e in Experiment.objects.all()}
        found = {}
        for m in mods:
            e = rows.get(m['slug']) or next((rows[s] for s in m.get('was', []) if s in rows), None)
            if e is not None:
                found[m['slug']] = e
        kept = {e.pk for e in found.values()}
        wanted_nos, wanted_slugs = {m['no'] for m in mods}, {m['slug'] for m in mods}
        park = [e for m in mods if (e := found.get(m['slug'])) and (e.no, e.slug) != (m['no'], m['slug'])]
        park += [e for e in rows.values() if e.pk not in kept and (e.no in wanted_nos or e.slug in wanted_slugs)]
        for e in park:
            if e.pk not in kept:            # a dropped module: keep its slug unless a current one needs it
                Experiment.objects.filter(pk=e.pk).update(no=30000 + e.pk, slug=e.slug if e.slug not in wanted_slugs else f'retired-{e.pk}-{e.slug}'[:120])
            else:
                Experiment.objects.filter(pk=e.pk).update(no=20000 + e.pk, slug=f'moving-{e.pk}')
        for m in mods:
            fields = {'no': m['no'], 'slug': m['slug'], 'title': m['title'], 'category': m['cat'], 'level': m['level'], 'description': m.get('description', '')}
            e = found.get(m['slug'])
            if e is None:
                Experiment.objects.create(**fields)
            else:
                Experiment.objects.filter(pk=e.pk).update(**fields)

    def demo(self):
        c, _ = College.objects.get_or_create(code='demo', defaults={'name': 'Demo College of Pharmacy', 'location_text': 'Rajouri Garden New Delhi', 'grievance_officer': 'Dr. Vara Prasad Saka', 'grievance_email': 'grievance@example.com'})

        def mk(username, first, last, role, pw, **kw):
            u, _ = User.objects.get_or_create(username=username, defaults={'first_name': first, 'last_name': last, 'role': role, 'college': c, **kw})
            u.role, u.college = role, c
            u.set_password(pw)
            u.save()
            return u
        mk('trial-demo@example.com', 'Trial', 'Visitor', Role.STUDENT, 'Demo@Trial2026', is_trial_account=True, email='trial-demo@example.com', institution='Any College')
        User.objects.filter(username='trial-demo@example.com').update(college=None)
        cadmin = mk('demo-admin', 'College', 'Admin', Role.COLLEGE_ADMIN, 'Demo@Admin2026')
        fac = mk('demo-faculty', 'Vara Prasad', 'Saka', Role.FACULTY, 'Demo@Faculty2026')
        mk('demo-assistant', 'Lab', 'Assistant', Role.LAB_ASSISTANT, 'Demo@Assist2026')
        Batch.objects.filter(college=c, name='B.Pharm Sem VI, Section A').update(name='B.Pharm Section A')    # earlier demo name
        b, _ = Batch.objects.get_or_create(college=c, name='B.Pharm Section A', defaults={'created_by': fac})
        b.faculty.add(fac)
        for i in range(1, 6):
            s = mk(f'demo-bp{i:03d}', f'Student{i}', 'Demo', Role.STUDENT, 'Demo@Student2026', roll_no=f'BP{i:03d}')
            Enrollment.objects.get_or_create(batch=b, student=s)
        now = timezone.now()
        for no, exam in ((25, False), (18, False), (42, True)):      # pA2, histamine matching, paw oedema
            e = Experiment.objects.get(no=no)
            Assignment.objects.get_or_create(batch=b, experiment=e, defaults={'due_at': now + timezone.timedelta(days=7), 'exam_mode': exam, 'time_limit_min': 45 if exam else None, 'max_attempts': 1 if exam else 2, 'created_by': fac})
        self.stdout.write(self.style.SUCCESS(f'Demo college ready. Class code for students to join: {b.class_code}'))
        self.stdout.write('  demo-admin / Demo@Admin2026 • demo-faculty / Demo@Faculty2026 • demo-assistant / Demo@Assist2026 • demo-bp001..005 / Demo@Student2026 • trial-demo@example.com / Demo@Trial2026 (free-trial account)')
