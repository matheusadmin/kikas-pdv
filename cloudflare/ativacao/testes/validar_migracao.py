from pathlib import Path
import sqlite3
import unittest

ROOT = Path(__file__).resolve().parents[1]
MIGRATION = ROOT / "migrations" / "0001_initial.sql"


class ActivationSchemaTests(unittest.TestCase):
    def setUp(self):
        self.db = sqlite3.connect(":memory:")
        self.db.execute("PRAGMA foreign_keys = ON")
        self.db.executescript(MIGRATION.read_text(encoding="utf-8"))
        self.db.execute(
            "INSERT INTO licenses (id, code_hash, status, issued_at) VALUES (?, ?, 'active', ?)",
            ("lic-1", "hash-1", "2026-12-20T00:00:00Z"),
        )

    def tearDown(self):
        self.db.close()

    def add_installation(self, installation_id, status="active"):
        self.db.execute(
            """INSERT INTO installations
               (id, license_id, public_key_jwk, public_key_fingerprint,
                status, activated_at, last_seen_at)
               VALUES (?, 'lic-1', '{}', ?, ?, ?, ?)""",
            (installation_id, f"fp-{installation_id}", status,
             "2026-12-20T00:00:00Z", "2026-12-20T00:00:00Z"),
        )

    def test_only_one_active_installation_per_license(self):
        self.add_installation("pc-1")
        with self.assertRaises(sqlite3.IntegrityError):
            self.add_installation("pc-2")

    def test_transfer_allows_new_installation_after_old_is_inactive(self):
        self.add_installation("pc-1")
        self.db.execute(
            "UPDATE installations SET status='transferred' WHERE id='pc-1'"
        )
        self.add_installation("pc-2")
        count = self.db.execute(
            "SELECT COUNT(*) FROM installations WHERE license_id='lic-1' AND status='active'"
        ).fetchone()[0]
        self.assertEqual(count, 1)

    def test_foreign_keys_reject_orphan_installation(self):
        with self.assertRaises(sqlite3.IntegrityError):
            self.db.execute(
                """INSERT INTO installations
                   (id, license_id, public_key_jwk, public_key_fingerprint,
                    status, activated_at, last_seen_at)
                   VALUES ('pc-x', 'missing', '{}', 'fp', 'active', 'now', 'now')"""
            )

    def test_status_check_rejects_unknown_license_status(self):
        with self.assertRaises(sqlite3.IntegrityError):
            self.db.execute("UPDATE licenses SET status='unknown' WHERE id='lic-1'")


if __name__ == "__main__":
    unittest.main(verbosity=2)
