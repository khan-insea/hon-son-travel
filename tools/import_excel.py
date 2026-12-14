"""Tạo assets/js/directory.js từ file Excel danh bạ.
Cách dùng:  pip install openpyxl
            python tools/import_excel.py "Danh_ba_du_lich_Hon_Son_cap_nhat.xlsx"
"""
import sys, json, re, unicodedata, os
import openpyxl

SHEET_CAT = {
    "Resort": "resort", "Khách sạn nhà nghỉ": "khach-san", "Homestay": "homestay",
    "Nhà hàng": "nha-hang", "Quán ăn": "quan-an", "Cà phê bar": "cafe",
    "Check-in": "checkin", "Vận chuyển": "dich-vu", "Trải nghiệm": "tour",
    "Công ty tour": "cong-ty-tour",
}
TYPE = {"resort": "Resort", "khach-san": "Khách sạn · Nhà nghỉ", "homestay": "Homestay",
        "nha-hang": "Nhà hàng", "quan-an": "Quán ăn", "cafe": "Cà phê · Bar", "checkin": "Điểm check-in",
        "dich-vu": "Vận chuyển", "tour": "Trải nghiệm", "cong-ty-tour": "Công ty tour",
        "ve-tau": "Vé tàu"}
AREA_FIX = {"Thiên Tuế": "Bãi Thiên Tuế", "Cầu cảng": "Cầu cảng Bãi Nhà"}
# Mục trùng giữa các sheet: bỏ qua bản ở sheet này, giữ bản ở sheet Công ty tour
SKIP = {"HS09-021", "HS09-022"}

# Mã -> id cố định (để giữ các liên kết trong blog) + nội dung mô tả bổ sung
OVERRIDES = {
  "HS07-001": dict(id="bai-bang", emoji="🏖️", area="Bãi Bàng", hot=True, tags=["Tắm biển", "Cắm trại", "Hoàng hôn"],
    short="Bãi biển được xem là đẹp nhất Hòn Sơn, cát trắng nước trong.",
    desc="Bãi Bàng có bờ cát trắng mịn, nước trong xanh và khá lặng vào mùa khô, rất hợp để tắm biển, chụp ảnh và cắm trại."),
  "HS07-002": dict(emoji="🪨", area="Bãi Xếp", short="Bãi biển với ghềnh đá xếp lớp, hoang sơ."),
  "HS07-003": dict(id="bai-nha", emoji="⚓", area="Bãi Nhà", tags=["Làng chài", "Cảng tàu"],
    short="Khu trung tâm, nơi tàu cập bến, tập trung nhà nghỉ, quán ăn.",
    desc="Bãi Nhà là nơi tàu cao tốc từ Rạch Giá cập bến và là khu dân cư sầm uất nhất đảo. Buổi chiều có thể dạo bờ kè, ngắm thuyền đánh cá."),
  "HS07-004": dict(id="bai-bac", emoji="🌊", area="Bãi Bấc", short="Bãi biển phía Bắc đảo, có cầu cảng và làng chài."),
  "HS07-005": dict(id="bai-giuong", emoji="🐟", area="Bãi Giếng", hot=True, tags=["Chợ", "Hải sản"],
    short="Có chợ hải sản sáng sớm, mua về nhờ quán chế biến.",
    desc="Bãi Giếng nổi tiếng với chợ hải sản buổi sáng. Du khách có thể mua hải sản rồi nhờ nhà nghỉ hoặc quán chế biến."),
  "HS07-006": dict(id="bai-thien-tue", emoji="🌅", area="Bãi Thiên Tuế", tags=["Hoàng hôn"],
    short="Bãi đá và cát hoang sơ, ngắm hoàng hôn đẹp."),
  "HS07-007": dict(emoji="🪨"), "HS07-008": dict(emoji="🪨"),
  "HS07-009": dict(id="dinh-ma-thien-lanh", emoji="⛰️", area="Núi Ma Thiên Lãnh", hot=True, tags=["Trekking", "Bình minh"],
    short="Đỉnh cao nhất đảo (khoảng 450 m), có điểm ngắm cảnh Sân Tiên.",
    desc="Ma Thiên Lãnh là đỉnh cao nhất trong 7 đỉnh núi của Hòn Sơn. Đường lên là lối mòn xuyên rừng; nên đi sáng sớm, mang giày bám tốt, nước uống và đi theo nhóm hoặc thuê người dẫn đường."),
  "HS07-010": dict(emoji="⛰️"), "HS07-011": dict(emoji="⛰️"), "HS07-012": dict(emoji="💧"),
  "HS07-013": dict(emoji="🌄", area="Núi Ma Thiên Lãnh"), "HS07-014": dict(emoji="🌴"), "HS07-015": dict(emoji="🐢"),
  "HS07-016": dict(emoji="🛣️"), "HS07-017": dict(emoji="⚓", area="Bãi Nhà"), "HS07-018": dict(emoji="⚓", area="Bãi Bấc"),
  "HS07-019": dict(emoji="🛵"), "HS07-020": dict(emoji="🛣️"), "HS07-021": dict(emoji="🎣", area="Bãi Giếng"),
  "HS07-022": dict(emoji="🎣", area="Bãi Bấc"), "HS07-023": dict(emoji="❤️"),
  "HS07-024": dict(emoji="🛕"), "HS07-025": dict(emoji="🛕"), "HS07-026": dict(emoji="🛕"),
  "HS07-027": dict(emoji="🛕"), "HS07-028": dict(emoji="🛕"), "HS07-029": dict(emoji="🛕"), "HS07-030": dict(emoji="🛕"),
  # Hãng tàu và đặt vé: tách khỏi sheet "Vận chuyển" thành danh mục "Vé tàu" (ve-tau)
  "HS08-001": dict(cat="ve-tau", emoji="⛴️", hot=True), "HS08-002": dict(cat="ve-tau", emoji="⛴️"),
  "HS08-003": dict(cat="ve-tau", emoji="⛴️"), "HS08-004": dict(cat="ve-tau", emoji="⛴️"),
  "HS08-005": dict(emoji="🚐"), "HS08-007": dict(emoji="🚲"), "HS08-010": dict(emoji="🚤"), "HS08-011": dict(emoji="🚤"),
  "HS08-012": dict(id="dv-ve-tau", cat="ve-tau", emoji="🎫"),
  "HS09-003": dict(emoji="🤿"), "HS09-004": dict(emoji="🎣"), "HS09-005": dict(emoji="🦑"), "HS09-006": dict(emoji="🏄"),
  "HS09-007": dict(emoji="🛶"), "HS09-008": dict(emoji="🥾", area="Núi Ma Thiên Lãnh"), "HS09-013": dict(emoji="⛺"),
  "HS09-014": dict(emoji="🍢"), "HS09-016": dict(emoji="🎉"), "HS09-017": dict(emoji="🐟"), "HS09-019": dict(emoji="🐟", area="Bãi Giếng"),
  "HS05-010": dict(emoji="🏮"), "HS05-011": dict(emoji="🐟", area="Bãi Giếng"),
  "HS04-004": dict(emoji="🛟"), "HS04-005": dict(emoji="🛟"),
}
# Điểm check-in có thật nhưng không có trong file Excel: giữ lại
EXTRA = [
  dict(id="cong-troi", code="", cat="checkin", name="Cổng Trời Hòn Sơn", type="Điểm check-in", emoji="⛩️", area="",
       short="Góc chụp ảnh nhìn ra biển và làng chài.", status="Cần xác minh",
       note="Không có trong danh bạ Excel; thông tin lấy từ các bài review du lịch."),
  dict(id="luoi-vo-cuc", code="", cat="checkin", name="Lưới vô cực", type="Điểm check-in", emoji="🕸️", area="",
       short="Võng lưới treo lơ lửng giữa trời và biển.", status="Cần xác minh",
       note="Không có trong danh bạ Excel; thông tin lấy từ các bài review du lịch."),
]

def slug(s):
    s = unicodedata.normalize("NFD", s.replace("đ", "d").replace("Đ", "D"))
    s = "".join(c for c in s if unicodedata.category(c) != "Mn").lower()
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")

def clean(v):
    return str(v).strip() if v not in (None, "") else ""

URL_KEYS = ("maps", "website", "social", "booking", "agent")


def safe_urls(v, code=""):
    """Chỉ giữ link http:// hoặc https:// (chặn javascript:, data:...). Nhiều link cách nhau bằng |."""
    if not v:
        return v
    keep = []
    for u in str(v).split("|"):
        u = u.strip()
        if not u:
            continue
        if re.match(r"(?i)^https?://[^\s/$.?#][^\s]*$", u):
            keep.append(u)
        else:
            print(f"Cảnh báo: bỏ link không hợp lệ ở mã {code}: {u[:60]}")
    return " | ".join(keep) if "|" in str(v) else (keep[0] if keep else "")


def main(path, out):
    wb = openpyxl.load_workbook(path, data_only=True)
    items, media, used = [], [], set()
    for ws in wb.worksheets:
        rows = [r for r in ws.iter_rows(values_only=True) if any(c is not None for c in r)]
        if not rows or rows[0][0] != "Mã":
            continue
        hdr = rows[0]
        for r in rows[1:]:
            d = {k: clean(v) for k, v in zip(hdr, r)}
            code = d["Mã"]
            if ws.title == "Blog truyền thông":
                if d["Tên / dịch vụ"] != "HSG Travel":  # HSG Travel đã có ở Công ty tour
                    media.append(dict(code=code, name=d["Tên / dịch vụ"],
                        url=safe_urls(d["Facebook / truyền thông"] or d["Website chính thức"], code), status=d["Trạng thái"]))
                continue
            cat = SHEET_CAT.get(ws.title)
            if not cat or code in SKIP:
                continue
            o = OVERRIDES.get(code, {})
            cat = o.get("cat", cat)
            area = AREA_FIX.get(d["Khu vực"], d["Khu vực"])
            name = d["Tên / dịch vụ"]
            iid = o.get("id") or slug(name)
            if iid in used:
                iid = iid + "-" + slug(code)
            used.add(iid)
            it = dict(id=iid, code=code, cat=cat, name=name, type=TYPE[cat],
                      area=o.get("area") or area, provider=d["Đơn vị cung cấp"],
                      phone=d["Hotline công khai"], maps=d["Google Maps"],
                      website=d["Website chính thức"], social=d["Facebook / truyền thông"],
                      booking=d["Booking trực tiếp"], agent=d["Booking đại lý / tham khảo"],
                      status=d["Trạng thái"], note=d["Ghi chú"])
            for k in ("emoji", "short", "desc", "tags", "hot"):
                if k in o:
                    it[k] = o[k]
            for k in URL_KEYS:  # bảo mật: chỉ giữ link http(s)
                it[k] = safe_urls(it.get(k), code)
            items.append({k: v for k, v in it.items() if v not in ("", None, [])})
    items += EXTRA
    with open(out, "w", encoding="utf-8") as f:
        f.write("/* TỰ ĐỘNG TẠO từ file Excel danh bạ bằng tools/import_excel.py.\n"
                "   Có thể sửa tay trực tiếp; nếu chạy lại script, các sửa tay sẽ bị ghi đè. */\n")
        f.write("window.LISTINGS = " + json.dumps(items, ensure_ascii=False, indent=1) + ";\n")
        f.write("window.MEDIA_LINKS = " + json.dumps(media, ensure_ascii=False, indent=1) + ";\n")
    print(f"Đã ghi {len(items)} địa điểm, {len(media)} liên kết truyền thông -> {out}")

if __name__ == "__main__":
    here = os.path.dirname(os.path.abspath(__file__))
    main(sys.argv[1], os.path.join(here, "..", "assets", "js", "directory.js"))
