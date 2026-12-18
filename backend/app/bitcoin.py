"""Bitcoin payment addresses.

Bills are quoted a fresh mainnet address. Addresses are generated with a real
Base58Check encoding (version byte + 20 random bytes + 4-byte double SHA-256
checksum) so they are well formed, but no wallet holds their keys: this app
simulates the bitcoin leg of the payment.
"""

import hashlib
import secrets

ALPHABET = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz"


def _base58encode(raw: bytes) -> str:
    number = int.from_bytes(raw, "big")
    encoded = ""
    while number > 0:
        number, remainder = divmod(number, 58)
        encoded = ALPHABET[remainder] + encoded

    leading_zeros = 0
    for byte in raw:
        if byte != 0:
            break
        leading_zeros += 1

    return "1" * leading_zeros + encoded


def new_bitcoin_address(version: bytes = b"\x00") -> str:
    payload = version + secrets.token_bytes(20)
    checksum = hashlib.sha256(hashlib.sha256(payload).digest()).digest()[:4]
    return _base58encode(payload + checksum)
