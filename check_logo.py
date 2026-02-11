
import os

try:
    with open("logo.png", "rb") as f:
        header = f.read(8)
        # PNG signature: 89 50 4E 47 0D 0A 1A 0A
        expected = b'\x89PNG\r\n\x1a\n'
        if header == expected:
            print("Logo is a valid PNG file.")
        else:
            print(f"Logo is NOT a valid PNG. Header: {header.hex()}")
            if header.startswith(b'\xFF\xD8\xFF'):
                print("It looks like a JPEG file.")
            elif header.startswith(b'RIFF') and header[8:12] == b'WEBP':
                print("It looks like a WEBP file.")
            else:
                print("Unknown format.")
except FileNotFoundError:
    print("Logo file not found.")
