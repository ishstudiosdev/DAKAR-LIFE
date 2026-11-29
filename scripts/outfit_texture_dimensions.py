"""Compute browser texture dimensions without changing their aspect ratio."""

def fit_dimensions(width, height, limit=2048):
    if width <= 0 or height <= 0 or limit <= 0:
        raise ValueError('Texture dimensions and limit must be positive')
    ratio = min(1, limit / max(width, height))
    return max(1, round(width * ratio)), max(1, round(height * ratio))
