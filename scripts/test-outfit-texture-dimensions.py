from outfit_texture_dimensions import fit_dimensions

assert fit_dimensions(4096, 1024) == (2048, 512)
assert fit_dimensions(1024, 4096) == (512, 2048)
assert fit_dimensions(4096, 4096) == (2048, 2048)
assert fit_dimensions(1024, 512) == (1024, 512)
assert fit_dimensions(100000, 1) == (2048, 1)
try:
    fit_dimensions(0, 1)
except ValueError:
    pass
else:
    raise AssertionError('Invalid dimensions should be rejected')
print('Outfit texture aspect-ratio checks pass')
