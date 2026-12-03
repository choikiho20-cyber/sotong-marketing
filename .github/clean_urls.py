# 12/3 배포 직전 dist 안 절대주소에서 .html 을 뗀다 (posts/48.html → posts/48, insurance/index.html → insurance/).
# 왜: Cloudflare Pages 가 .html 주소를 308 로 떼어 내서, canonical·사이트맵이 .html 이면 구글이
#     「리디렉션이 포함된 페이지」「적절한 표준 태그가 포함된 대체 페이지」로 색인에서 뺀다(서치콘솔 11/26·12/3).
# 왜 저장소가 아니라 여기서: 글해줌 발행기와 admin.html 이 가장 큰 번호 글을 복제한 뒤 'posts/\d+\.html' 정규식으로
#     새 번호를 넣는다. 저장소 견본에서 .html 을 떼면 새 글 canonical 이 옛 글을 가리킨다. 그래서 모든 발행 경로가
#     지나는 배포 단계 한 곳에서 고친다. 발행기가 확장자 없는 주소를 쓰게 되면 이 단계는 아무것도 안 바꾼다.
import pathlib
import re
import sys

URL = re.compile(r"https://sotongmk\.com/[^\s\"'<>()]*?\.html(?![\w.])")


def clean(text):
    return URL.sub(lambda m: m.group(0)[:-10] if m.group(0).endswith("/index.html") else m.group(0)[:-5], text)


if __name__ == "__main__":
    assert clean('href="https://sotongmk.com/posts/48.html"') == 'href="https://sotongmk.com/posts/48"'
    assert clean("<loc>https://sotongmk.com/blog.html</loc>") == "<loc>https://sotongmk.com/blog</loc>"
    assert clean("(https://sotongmk.com/insurance/index.html)") == "(https://sotongmk.com/insurance/)"
    assert clean("https://sotongmk.com/index.html") == "https://sotongmk.com/"
    assert clean("https://sotongmk.com/assets/img/og-cover.jpg") == "https://sotongmk.com/assets/img/og-cover.jpg"
    root = pathlib.Path(sys.argv[1])
    n = 0
    for f in root.rglob("*"):
        if f.suffix in (".html", ".xml", ".txt") and f.is_file():
            t = f.read_text(encoding="utf-8")
            c = clean(t)
            if c != t:
                f.write_text(c, encoding="utf-8")
                n += 1
    print(f"clean_urls: {n} files")
