import os
import time

from app import storage


def test_save_ve_find(tmp_path, monkeypatch):
    monkeypatch.setattr(storage, "BASE_DIR", tmp_path)
    rid = storage.save(b"veri", "jpeg")
    assert len(rid) == 32
    p = storage.find(rid)
    assert p is not None and p.read_bytes() == b"veri" and p.suffix == ".jpg"


def test_find_gecersiz_id(tmp_path, monkeypatch):
    monkeypatch.setattr(storage, "BASE_DIR", tmp_path)
    assert storage.find("../../etc/passwd") is None
    assert storage.find("kisa") is None
    assert storage.find("f" * 32) is None  # geçerli biçim ama yok


def test_cleanup_eskiyi_siler(tmp_path, monkeypatch):
    monkeypatch.setattr(storage, "BASE_DIR", tmp_path)
    eski = storage.find(storage.save(b"eski", "png"))
    yeni = storage.find(storage.save(b"yeni", "png"))
    once = time.time() - 7200
    os.utime(eski, (once, once))
    assert storage.cleanup(max_age=3600) == 1
    assert not eski.exists() and yeni.exists()


def test_cleanup_yarisma_durumunda_cokmez(tmp_path, monkeypatch):
    # Tarama sırasında dosya kaybolursa (eşzamanlı silme) süpürme çökmemeli
    monkeypatch.setattr(storage, "BASE_DIR", tmp_path)
    eski = storage.find(storage.save(b"eski", "png"))
    once = time.time() - 7200
    os.utime(eski, (once, once))

    orijinal_stat = type(eski).stat

    def kaybolan_stat(self, **kw):
        if self == eski:
            self.unlink(missing_ok=True)  # başka bir süreç dosyayı sildi
            raise FileNotFoundError(str(self))
        return orijinal_stat(self, **kw)

    monkeypatch.setattr(type(eski), "stat", kaybolan_stat)
    assert storage.cleanup(max_age=3600) == 0  # çökmek yerine dosyayı atlar
