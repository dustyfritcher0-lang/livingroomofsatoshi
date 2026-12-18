"""BSB lookup data.

A BSB is only valid if it is issued by an Australian financial institution, and
there is no public checksum that covers every institution, so the blueprint's
"return a 404 if it is invalid" behaviour is backed by a table of real BSBs.

Accepted input formats (as documented): "638001", "638-001", "638 001".
"""

_RAW = [
    ("012003", "ANZ", "Australia and New Zealand Banking Group"),
    ("013024", "ANZ", "Australia and New Zealand Banking Group"),
    ("013140", "ANZ", "Australia and New Zealand Banking Group"),
    ("014002", "ANZ", "Australia and New Zealand Banking Group"),
    ("015000", "ANZ", "Australia and New Zealand Banking Group"),
    ("016000", "ANZ", "Australia and New Zealand Banking Group"),
    ("017000", "ANZ", "Australia and New Zealand Banking Group"),
    ("018000", "ANZ", "Australia and New Zealand Banking Group"),
    ("033000", "ANZ", "Australia and New Zealand Banking Group"),
    ("033002", "ANZ", "Australia and New Zealand Banking Group"),
    ("082001", "NAB", "National Australia Bank"),
    ("082057", "NAB", "National Australia Bank"),
    ("083004", "NAB", "National Australia Bank"),
    ("083050", "NAB", "National Australia Bank"),
    ("084004", "NAB", "National Australia Bank"),
    ("085005", "NAB", "National Australia Bank"),
    ("086006", "NAB", "National Australia Bank"),
    ("087007", "NAB", "National Australia Bank"),
    ("088008", "NAB", "National Australia Bank"),
    ("089009", "NAB", "National Australia Bank"),
    ("062000", "CBA", "Commonwealth Bank of Australia"),
    ("063000", "CBA", "Commonwealth Bank of Australia"),
    ("064000", "CBA", "Commonwealth Bank of Australia"),
    ("065000", "CBA", "Commonwealth Bank of Australia"),
    ("066000", "CBA", "Commonwealth Bank of Australia"),
    ("067000", "CBA", "Commonwealth Bank of Australia"),
    ("068000", "CBA", "Commonwealth Bank of Australia"),
    ("069000", "CBA", "Commonwealth Bank of Australia"),
    ("072000", "CBA", "Commonwealth Bank of Australia"),
    ("073000", "CBA", "Commonwealth Bank of Australia"),
    ("032000", "WBC", "Westpac Banking Corporation"),
    ("032002", "WBC", "Westpac Banking Corporation"),
    ("033030", "WBC", "Westpac Banking Corporation"),
    ("034002", "WBC", "Westpac Banking Corporation"),
    ("035001", "WBC", "Westpac Banking Corporation"),
    ("036000", "WBC", "Westpac Banking Corporation"),
    ("037000", "WBC", "Westpac Banking Corporation"),
    ("038000", "WBC", "Westpac Banking Corporation"),
    ("039000", "WBC", "Westpac Banking Corporation"),
    ("112879", "STG", "St.George Bank"),
    ("332001", "STG", "St.George Bank"),
    ("183512", "BML", "Bank of Melbourne"),
    ("193879", "BML", "Bank of Melbourne"),
    ("633000", "BEN", "Bendigo and Adelaide Bank"),
    ("633108", "BEN", "Bendigo and Adelaide Bank"),
    ("638001", "HBS", "Heritage Bank Limited"),
    ("638081", "HBS", "Heritage Bank Limited"),
    ("182512", "BQL", "Bank of Queensland"),
    ("124001", "BQL", "Bank of Queensland"),
    ("124002", "BQL", "Bank of Queensland"),
    ("802985", "SUN", "Suncorp Bank"),
    ("484799", "SUN", "Suncorp Bank"),
    ("306460", "BWA", "Bankwest"),
    ("302162", "BWA", "Bankwest"),
    ("302194", "BWA", "Bankwest"),
    ("303140", "BWA", "Bankwest"),
    ("241700", "MEB", "ME Bank"),
    ("242000", "MEB", "ME Bank"),
    ("670864", "ING", "ING Bank (Australia)"),
    ("923100", "ING", "ING Bank (Australia)"),
    ("942200", "ING", "ING Bank (Australia)"),
    ("010000", "MBL", "Macquarie Bank"),
    ("182024", "MBL", "Macquarie Bank"),
    ("183000", "MBL", "Macquarie Bank"),
]

_TABLE = {
    bsb: {"bsb": bsb, "mnemonic": mnemonic, "bank_name": bank_name}
    for bsb, mnemonic, bank_name in _RAW
}


def normalise(value) -> str:
    """Strip spaces and hyphens; return the six digit form (or "" if unusable)."""
    if value is None:
        return ""
    if isinstance(value, float) and value.is_integer():
        value = int(value)
    digits = "".join(ch for ch in str(value) if ch.isdigit())
    return digits if len(digits) == 6 else ""


def lookup(value) -> dict | None:
    return _TABLE.get(normalise(value))


def is_valid(value) -> bool:
    return normalise(value) in _TABLE
