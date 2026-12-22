"""Résume l'en-tête de Liste.txt en JSON et refuse de publier une liste anormale.

Usage : python scripts/resume_liste.py dist/Liste.txt dist/Liste.json
"""

import json
import re
import sys
from pathlib import Path

MINIMUM = 1_000_000  # la liste en compte environ 4 millions : en dessous, la génération a échoué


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
    Path(sys.argv[2]).write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")
    print(data)
