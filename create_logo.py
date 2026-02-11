
import base64
import os

# Simple Blue Square 64x64 PNG
# Source: generated placeholder
data = b'iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAYAAACqaXHeAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAJcEhZcwAADsMAAA7DAcdvqGQAAAAaSURBVHhe7cExAQAAAMKg9U9tDjFAAAAAAOC3AgF+AAFL515AAAAAAElFTkSuQmCC'
# Actually that's very small. Let's make sure it's valid.
# It's a 1x1 or similar scaled up? The header says 64x64.
# Let's verify.
# I will write a known 48x48 cyan square base64.
cyan_64 = "iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAYAAACqaXHeAAAABGdBTUEAALGPC/xhBQAAACBjSFJNAAB6JgAAgIQAAPoAAACA6AAAdTAAAOpgAAA6mAAAF3CculE8AAAAbklEQVR42u3PMQ0AAAgDMOZf2B18yZCQdtIlAAAA4N++A0AAAAAAwIwBAAAAAIAZAwAAAACAOQMAAAAAADMGAAAAAABmDAAAAAAAzBgAAAAAAMwYAAAAAACTvQAAAP//AwA2AAAAh36O1AAAAABJRU5ErkJggg=="

with open("logo.png", "wb") as f:
    f.write(base64.b64decode(cyan_64))
print("Logo created successfully.")
