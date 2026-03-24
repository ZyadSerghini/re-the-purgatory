import base as base

def ground(y_ground = -300):
    """Draws a 600px long line on a given y level that will serve as the ground."""
    base.line(-510, y_ground, 450, y_ground)