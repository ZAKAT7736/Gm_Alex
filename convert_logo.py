
import os
from PIL import Image

try:
    # Try opening logo.jpg
    if os.path.exists("logo.jpg"):
        img = Image.open("logo.jpg")
        img.save("logo.png")
        print("Successfully converted logo.jpg to logo.png")
        # Remove the jpg to avoid confusion
        os.remove("logo.jpg")
    # If logo.jpg doesn't exist, maybe it's already logo.png but we need to ensure it's valid?
    elif os.path.exists("logo.png"):
        try:
             img = Image.open("logo.png")
             # Try verify
             img.verify()
             if img.format != 'PNG':
                 # Re-save properly
                 img = Image.open("logo.png") # reopen after verify
                 img.save("logo_temp.png")
                 os.replace("logo_temp.png", "logo.png")
                 print("Corrected logo.png format.")
             else:
                 print("logo.png is already valid.")
        except Exception as e:
             # If broken, try open as any format and save as png
             # This is tricky without knowing content. Assuming PIL handles detection.
             pass
    else:
        print("No logo found.")
except Exception as e:
    print(f"Error: {e}")
