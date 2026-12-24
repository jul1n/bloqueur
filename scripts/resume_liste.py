"""Résume l'en-tête de Liste.txt en JSON et refuse de publier une liste anormale.

Usage : python scripts/resume_liste.py dist/Liste.txt dist/Liste.json
"""

import json
import os
import re
import sys
from pathlib import Path

MINIMUM = 1_000_000  # en dessous, la génération a échoué
BAISSE_MAX = 0.20  # par rapport à la dernière liste publiée ; ACCEPTER_BAISSE=1 pour une baisse voulue
SITES = Path(__file__).resolve().parent.parent / "config" / "sites-courants.txt"


def sites_bloques(path: Path) -> list[str]:
    """Sites courants que la liste bloquerait, directement ou par un domaine parent."""
    sites = {l.strip().lower() for l in SITES.read_text(encoding="utf-8").splitlines() if l.strip() and not l.startswith("#")}
    interdits = sites | {"www." + s for s in sites} | {s.split(".", i)[i] for s in sites for i in range(1, s.count(".") + 1)}
    with path.open(encoding="utf-8") as f:
        domaines = (l.strip().removeprefix("0.0.0.0 ").removeprefix("||").removesuffix("^") for l in f)
        return [d for d in domaines if d in interdits]


def resume(path: Path) -> dict:
    with path.open(encoding="utf-8") as f:
        head = "".join(line for _, line in zip(range(12), f))
    count = int(re.search(r"Domaines : (\d+)", head).group(1))
    date = re.search(r"Généré le : (\S+)", head).group(1)
    diff = re.search(r"\+(\d+) / -(\d+)", head)
    return {
        "genere_le": date + "Z",
        "domaines": count,
        "ajoutes": int(diff.group(1)) if diff else None,
        "retires": int(diff.group(2)) if diff else None,
        "octets": path.stat().st_size,
    }


if __name__ == "__main__":
    data = resume(Path(sys.argv[1]))
    if data["domaines"] < MINIMUM:
        sys.exit(f"Liste anormalement courte ({data['domaines']} domaines) : publication annulée.")
    if bloques := sites_bloques(Path(sys.argv[1])):
        sys.exit(f"Sites courants bloqués : {', '.join(bloques[:20])}. Publication annulée.")
    sortie = Path(sys.argv[2])
    if sortie.exists() and os.environ.get("ACCEPTER_BAISSE") != "1":
        avant = json.loads(sortie.read_text(encoding="utf-8"))["domaines"]
        if data["domaines"] < avant * (1 - BAISSE_MAX):
            sys.exit(f"Baisse anormale ({avant} -> {data['domaines']} domaines) : publication annulée.")
    sortie.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")
    print(data)
