
import zlib
import struct
import math

def write_png(buf, width, height):
    width_byte_4 = width * 4
    raw_data = b"".join(b'\x00' + buf[span:span + width_byte_4] for span in range(0, len(buf), width_byte_4))
    
    def png_pack(png_tag, data):
        chunk_head = png_tag + data
        return (struct.pack("!I", len(data)) +
                chunk_head +
                struct.pack("!I", 0xFFFFFFFF & zlib.crc32(chunk_head)))

    return b"".join([
        b'\x89PNG\r\n\x1a\n',
        png_pack(b'IHDR', struct.pack("!2I5B", width, height, 8, 6, 0, 0, 0)),
        png_pack(b'IDAT', zlib.compress(raw_data, 9)),
        png_pack(b'IEND', b"")
    ])

W, H = 128, 128
buf = bytearray(W * H * 4)

BG_COLOR = (20, 20, 35, 255)
FILL_COLOR = (160, 32, 240, 255)
OUTLINE_COLOR = (0, 255, 255, 255)

# Coordinate system
# G: 10 to 60. M: 65 to 115.
# Height: 20 to 108.
THICKNESS = 16

def is_in_G(x, y):
    # Box check
    if x < 10 or x > 60 or y < 20 or y > 108: return False
    
    # Outer G shape
    # Left vertical
    if x < 10 + THICKNESS: return True
    # Top horizontal
    if y < 20 + THICKNESS: return True
    # Bottom horizontal
    if y > 108 - THICKNESS: return True
    # Right bottom quarter vertical
    if x > 60 - THICKNESS and y > 64: return True
    # Middle horizontal shelf
    if y > 64 - THICKNESS and y < 64 and x > 35: return True
    
    return False

def is_in_M(x, y):
    # Box check
    if x < 65 or x > 115 or y < 20 or y > 108: return False
    
    # Left Vertical
    if x < 65 + THICKNESS: return True
    # Right Vertical
    if x > 115 - THICKNESS: return True
    
    # Diagonals V shape
    # Center point (90, 64) ?
    # Left diag: (65, 20) to (90, 64)
    # Right diag: (115, 20) to (90, 64)
    
    # Distance to line segment check is best
    # Segment 1: (72, 20) to (90, 64)
    # Segment 2: (108, 20) to (90, 64)
    
    def dist_seg(px, py, x1, y1, x2, y2):
        l2 = (x1-x2)**2 + (y1-y2)**2
        if l2 == 0: return math.sqrt((px-x1)**2 + (py-y1)**2)
        t = ((px-x1)*(x2-x1) + (py-y1)*(y2-y1)) / l2
        t = max(0, min(1, t))
        ppx, ppy = x1 + t*(x2-x1), y1 + t*(y2-y1)
        return math.sqrt((px-ppx)**2 + (py-ppy)**2)
        
    d1 = dist_seg(x, y, 70, 20, 90, 64)
    d2 = dist_seg(x, y, 110, 20, 90, 64)
    
    if d1 < THICKNESS/2.0 or d2 < THICKNESS/2.0:
        return True
        
    return False

# Fill buffer
for y in range(H):
    for x in range(W):
        idx = (y * W + x) * 4
        buf[idx:idx+4] = BG_COLOR

for y in range(H):
    for x in range(W):
        idx = (y * W + x) * 4
        
        inside = is_in_G(x, y) or is_in_M(x, y)
        outline = False
        
        if not inside:
            # Check neighborhood for outline
            for dy in range(-2, 3):
                for dx in range(-2, 3):
                    if is_in_G(x+dx, y+dy) or is_in_M(x+dx, y+dy):
                        outline = True
                        break
                if outline: break
        
        if inside:
            buf[idx:idx+4] = FILL_COLOR
        elif outline:
            buf[idx:idx+4] = OUTLINE_COLOR
            
        # Rounded corners of icon
        R = 24
        d2_tr = (x-(W-R))**2 + (y-R)**2
        d2_tl = (x-R)**2 + (y-R)**2
        d2_bl = (x-R)**2 + (y-(H-R))**2
        d2_br = (x-(W-R))**2 + (y-(H-R))**2
        
        if (x>W-R and y<R and d2_tr > R**2) or \
           (x<R and y<R and d2_tl > R**2) or \
           (x<R and y>H-R and d2_bl > R**2) or \
           (x>W-R and y>H-R and d2_br > R**2):
            buf[idx+3] = 0

with open("logo.png", "wb") as f:
    f.write(write_png(buf, W, H))
