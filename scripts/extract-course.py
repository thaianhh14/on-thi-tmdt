"""Extract slide text in presentation order from the supplied PPTX files."""
import argparse
import json
import posixpath
import re
from pathlib import Path
from xml.etree import ElementTree as ET
from zipfile import ZipFile

NS = {
    "a": "http://schemas.openxmlformats.org/drawingml/2006/main",
    "p": "http://schemas.openxmlformats.org/presentationml/2006/main",
    "r": "http://schemas.openxmlformats.org/officeDocument/2006/relationships",
}
GROUPS = {"LÝ THUYẾT": "lt", "THỰC HÀNH": "th"}
CONTACT = re.compile(
    r"[\w.+-]+@[\w.-]+\.[a-z]{2,}|(?:\+84|0)[\s.()-]*\d(?:[\s.()-]*\d){8,9}(?!\d)",
    re.IGNORECASE,
)


def without_contact(text):
    if "://" in text:
        return text
    return CONTACT.sub("", text).strip()


def relationships(package, part):
    folder, filename = posixpath.split(part)
    relation_part = posixpath.join(folder, "_rels", filename + ".rels")
    try:
        relations = ET.fromstring(package.read(relation_part))
    except KeyError:
        return {}
    return {
        el.attrib["Id"]: (
            el.attrib["Type"].rsplit("/", 1)[-1],
            posixpath.normpath(posixpath.join(folder, el.attrib["Target"])).lstrip("/"),
        )
        for el in relations
        if el.attrib.get("TargetMode") != "External"
    }


def paragraphs(element):
    rows = []
    for paragraph in element.findall(".//a:p", NS):
        line = "".join(
            "\n" if child.tag.endswith("}br") else "".join(child.itertext())
            for child in paragraph
            if child.tag.endswith(("}r", "}fld", "}br"))
        )
        for part in line.splitlines():
            if text := without_contact(" ".join(part.split())):
                rows.append(text)
    return rows


def placeholder(shape):
    node = shape.find(".//p:ph", NS)
    return node.get("type", "") if node is not None else ""


def extract_slide(package, part, number):
    page = ET.fromstring(package.read(part))
    tree = page.find(".//p:spTree", NS)
    shapes = [el for el in tree.iter() if el.tag.endswith("}sp")]
    title = next(
        (" ".join(paragraphs(shape)) for shape in shapes if placeholder(shape) in ("title", "ctrTitle") and paragraphs(shape)),
        None,
    )
    rows = paragraphs(tree)
    tables = [
        [
            [" / ".join(paragraphs(cell)) for cell in row.findall("a:tc", NS)]
            for row in table.findall("a:tr", NS)
        ]
        for table in tree.findall(".//a:tbl", NS)
    ]
    notes = []
    for kind, target in relationships(package, part).values():
        if kind == "diagramData":
            rows.extend(paragraphs(ET.fromstring(package.read(target))))
        elif kind == "notesSlide":
            note_page = ET.fromstring(package.read(target))
            for shape in note_page.findall(".//p:sp", NS):
                if placeholder(shape) == "body":
                    notes.extend(paragraphs(shape))
    rows = list(dict.fromkeys(rows))
    first_text = next((row for row in rows if len(row) > 3 and not row.isdigit()), None)
    result = {"number": number, "title": (title or first_text or f"Slide {number}")[:150], "lines": rows}
    if tables:
        result["tables"] = tables
    if len(" ".join(notes)) >= 30:
        result["notes"] = list(dict.fromkeys(notes))
    return result


def extract_deck(path, group):
    number = int(re.search(r"\d+", path.stem).group())
    index = "ppt/presentation.xml"
    with ZipFile(path) as package:
        presentation = ET.fromstring(package.read(index))
        relations = relationships(package, index)
        slide_ids = presentation.findall("p:sldIdLst/p:sldId", NS)
        slides = [
            extract_slide(package, relations[item.attrib[f"{{{NS['r']}}}id"]][1], i)
            for i, item in enumerate(slide_ids, 1)
        ]
    return {
        "id": f"{group}{number}", "group": group, "number": number,
        "filename": path.name, "slides": slides,
    }


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("source", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    decks = [
        extract_deck(path, group)
        for folder, group in GROUPS.items()
        for path in sorted((args.source / folder).glob("*.pptx"))
    ]
    if not decks or any(not deck["slides"] for deck in decks):
        raise SystemExit("No complete decks found.")
    args.output.write_text(json.dumps(decks, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n")
    for deck in decks:
        print(deck["id"], len(deck["slides"]), sum(bool(slide["lines"]) for slide in deck["slides"]))


if __name__ == "__main__":
    main()
