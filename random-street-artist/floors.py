import roofs
import facade as face
import random

def ground_floor(x = -150, y_ground = -300, c_facade = "red", c_door = "yellow"):
    """Draws ground floor"""
    
    face.base.tt.fillcolor(c_facade)
    face.base.tt.begin_fill()
    face.base.rectangle(x, y_ground)
    face.base.tt.end_fill()
    
    face.facade(x, y_ground, c_door, 0)

def regular_floor(x =-150, y_ground = -240, color = "red", level = 1):
    """Draws a non ground floor"""
    
    face.base.tt.fillcolor(color)
    face.base.tt.begin_fill()
    face.base.rectangle(x, y_ground)
    face.base.tt.end_fill()
    
    face.facade(x, y_ground, color, level)

def roof(x = -150, y_ground = -300, floor_number = 1):
    """Randomly selects a roof style, equal odds"""
    
    test = random.randint(1,2)
    if test == 1:
        roofs.triangle_roof(x, y_ground, floor_number)
    else:
        roofs.flat_roof(x, y_ground, floor_number)