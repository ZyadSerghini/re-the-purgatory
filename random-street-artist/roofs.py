import base as base

def triangle_roof(x=-150, y=-300, floor_number = 4):
    """Draws a triangular roof."""
    
    base.tt.fillcolor("black")
    base.tt.begin_fill()
    base.line(x + 90, y + floor_number * 60, x, y + (floor_number + 1) * 60)
    base.line(x, y + (floor_number + 1)*60, x - 90, y + floor_number * 60)
    base.line(x - 90, y + floor_number * 60, x + 90, y + floor_number * 60)
    base.tt.end_fill()
    
def flat_roof(x=-150, y=-300, floor_number=1):
    """Draws a flat roof"""
    
    base.tt.pensize(5)
    base.line(x-90, y + floor_number * 60, x + 90, y + floor_number * 60)
    base.tt.pensize(1)