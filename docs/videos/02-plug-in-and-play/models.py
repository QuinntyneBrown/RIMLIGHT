"""Procedural product models for the unboxing film. Units inside models are centimetres."""
import bpy, math, numpy as np, openvdb
from mathutils import Vector, Matrix

FONT = "/System/Library/Fonts/HelveticaNeue.ttc"
ORANGE, BLUE, CHALK = (1.0, 0.27, 0.03), (0.06, 0.42, 1.0), (1, 0.93, 0.82)

# ---------- materials ----------
def mat(name, color=(.02, .02, .022), rough=.45, metal=0, emit=None, power=0, coat=0, bump=0, bump_scale=60, trans=0, alpha=1):
    m = bpy.data.materials.get(name)
    if m: return m
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; b = nt.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    b.inputs["Coat Weight"].default_value = coat
    b.inputs["Coat Roughness"].default_value = .12
    b.inputs["Transmission Weight"].default_value = trans
    if emit:
        b.inputs["Emission Color"].default_value = (*emit, 1)
        b.inputs["Emission Strength"].default_value = power
    if bump:
        tc = nt.nodes.new("ShaderNodeTexCoord")
        v = nt.nodes.new("ShaderNodeTexVoronoi"); v.inputs["Scale"].default_value = bump_scale
        bp = nt.nodes.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = bump; bp.inputs["Distance"].default_value = .02
        nt.links.new(tc.outputs["Object"], v.inputs["Vector"])
        nt.links.new(v.outputs["Distance"], bp.inputs["Height"])
        nt.links.new(bp.outputs["Normal"], b.inputs["Normal"])
    return m

def image_mat(name, path, power=1.0):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    i = nt.nodes.new("ShaderNodeTexImage"); i.image = bpy.data.images.load(path)
    b.inputs["Base Color"].default_value = (0, 0, 0, 1); b.inputs["Roughness"].default_value = .3; b.inputs["Specular IOR Level"].default_value = 0
    nt.links.new(i.outputs["Color"], b.inputs["Emission Color"]); b.inputs["Emission Strength"].default_value = power
    return m

# ---------- mesh helpers ----------
def obj(name, verts, faces, material=None, parent=None, smooth=True):
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); me.update()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    if smooth: me.shade_smooth()
    if material: me.materials.append(material)
    if parent: o.parent = parent
    return o

def empty(name, parent=None, loc=(0, 0, 0)):
    o = bpy.data.objects.new(name, None); bpy.context.collection.objects.link(o)
    o.location = loc; o.parent = parent; return o

def lathe(name, profile, material, parent=None, loc=(0, 0, 0), n=72):
    v, f = [], []
    for r, z in profile:
        for i in range(n):
            a = 2 * math.pi * i / n; v.append((r * math.cos(a), r * math.sin(a), z))
    for j in range(len(profile) - 1):
        for i in range(n):
            k = (i + 1) % n; f.append((j * n + i, j * n + k, (j + 1) * n + k, (j + 1) * n + i))
    o = obj(name, v, f, material, parent); o.location = loc
    o.data.validate(); return o

def rbox(name, size, r, material, parent=None, loc=(0, 0, 0), seg=4):
    bpy.ops.mesh.primitive_cube_add(size=1); o = bpy.context.object; o.name = name
    o.scale = size; bpy.ops.object.transform_apply(location=False, scale=True)
    m = o.modifiers.new("b", "BEVEL"); m.width = r; m.segments = seg; m.limit_method = "NONE"
    bpy.ops.object.modifier_apply(modifier="b"); o.data.shade_smooth()
    o.data.materials.append(material); o.parent = parent; o.location = loc; return o

def text(body, size, material, parent=None, loc=(0, 0, 0), rot=(0, 0, 0), depth=.01, align="CENTER", font=FONT, space=1):
    c = bpy.data.curves.new(body, "FONT"); c.body = body; c.size = size; c.extrude = depth
    c.align_x = align; c.align_y = "CENTER"; c.space_character = space
    c.font = bpy.data.fonts.load(font, check_existing=True)
    o = bpy.data.objects.new("t_" + body, c); bpy.context.collection.objects.link(o)
    c.materials.append(material); o.parent = parent; o.location = loc; o.rotation_euler = rot; return o

# ---------- signed distance fields ----------
def smin(a, b, k):
    h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)

class Field:
    def __init__(s, lo, hi, vox):
        s.lo, s.vox = np.array(lo, np.float32), vox
        s.n = np.ceil((np.array(hi) - s.lo) / vox).astype(int)
        s.X, s.Y, s.Z = np.meshgrid(*[s.lo[i] + vox * np.arange(s.n[i], dtype=np.float32) for i in range(3)], indexing="ij")
    def mesh(s, name, d, material, parent=None, adapt=.0):
        band = 4 * s.vox
        g = openvdb.FloatGrid(background=float(band)); g.copyFromArray(np.clip(d, -band, band).astype(np.float32))
        p, t, q = g.convertToPolygons(isovalue=0, adaptivity=adapt)
        p = p * s.vox + s.lo
        faces = [tuple(int(i) for i in f[::-1]) for f in q] + [tuple(int(i) for i in f[::-1]) for f in t]
        return obj(name, p.tolist(), faces, material, parent)

def ellipsoid(F, c, r):
    x, y, z = (F.X - c[0]) / r[0], (F.Y - c[1]) / r[1], (F.Z - c[2]) / r[2]
    k = np.sqrt(x * x + y * y + z * z); return (k - 1) * min(r)
def box(F, c, h, r=0.0, X=None):
    x = np.abs((F.X if X is None else X) - c[0]) - h[0] + r; y = np.abs(F.Y - c[1]) - h[1] + r; z = np.abs(F.Z - c[2]) - h[2] + r
    return np.sqrt(np.maximum(x, 0) ** 2 + np.maximum(y, 0) ** 2 + np.maximum(z, 0) ** 2) + np.minimum(np.maximum(np.maximum(x, y), z), 0) - r
def capsule(F, a, b, ra, rb, X):
    a, b = np.array(a), np.array(b); ab = b - a
    px, py, pz = X - a[0], F.Y - a[1], F.Z - a[2]
    t = np.clip((px * ab[0] + py * ab[1] + pz * ab[2]) / ab.dot(ab), 0, 1)
    return np.sqrt((px - ab[0] * t) ** 2 + (py - ab[1] * t) ** 2 + (pz - ab[2] * t) ** 2) - (ra + (rb - ra) * t)
def cyl(F, c, r, z0, z1):
    d = np.sqrt((F.X - c[0]) ** 2 + (F.Y - c[1]) ** 2) - r
    return np.maximum(d, np.maximum(z0 - F.Z, F.Z - z1))

LS, RS, DP, FB, GUIDE = (-4.35, 1.6), (2.15, -.80), (-2.15, -.80), (4.35, 1.6), (0, 2.75)

def body_sdf(F):
    ax = np.abs(F.X)
    d = box(F, (0, .55, -.1), (5.0, 3.25, 1.7), 1.35)
    sh = np.sqrt(((ax - 4.35) / 3.15) ** 2 + ((F.Y - 1.45) / 3.15) ** 2 + ((F.Z + .1) / 2.0) ** 2)
    d = smin(d, (sh - 1) * 2.0, .9)
    d = smin(d, capsule(F, (5.0, .5, -.35), (6.15, -4.1, -1.05), 2.2, 1.5, ax), 1.3)
    top = F.Z - (1.55 - .010 * F.X ** 2 - .016 * (F.Y - 1) ** 2)   # gently domed face
    d = smax(d, top, .55)
    return d

def controller(parent=None, vox=.032):
    """Returns a dict of the animated parts. Face up is +Z, top edge is +Y."""
    root = empty("controller", parent)
    shell = mat("shell", (.012, .012, .014), .42, bump=.06, bump_scale=9)
    grip = mat("grip", (.010, .010, .012), .62, bump=.55, bump_scale=7.5)
    gloss = mat("gloss", (.008, .008, .010), .13, coat=.6)
    rubber = mat("rubber", (.012, .012, .013), .55, bump=.2, bump_scale=14)
    dark = mat("dark", (.003, .003, .004), .7)
    metal = mat("contact", (.8, .78, .72), .22, 1)
    F = Field((-8.6, -6.4, -3.4), (8.6, 5.2, 2.2), vox)
    B = body_sdf(F)
    d = B.copy()
    d = smax(d, -cyl(F, LS, 1.5, .75, 9), .16)
    d = smax(d, -cyl(F, RS, 1.38, .85, 9), .14)
    d = smax(d, -ellipsoid(F, (*DP, 2.35), (1.62, 1.62, 1.25)), .14)
    # Seam around the body, and the bumper line across the top edge
    d = np.maximum(d, -np.maximum(np.abs(F.Z + .35) - .03, -(B + .07)))
    bump_zone = np.maximum(3.05 + .035 * F.X ** 2 * 0 - F.Y, np.maximum(-.62 - F.Z, 1.32 - np.abs(F.X)))
    d = np.maximum(d, -(np.maximum(np.maximum(3.0 - F.Y, np.maximum(-.67 - F.Z, 1.27 - np.abs(F.X))), -(B + .5))))
    # Battery bay on the back: an outline step for the door and a deep well for two cells
    door = np.maximum(box(F, (0, .75, -2.4), (3.15, 1.95, 1.6), .28), -9)
    well = box(F, (0, .75, -1.6), (2.72, 1.60, 1.42), .12)
    full = d
    d = np.maximum(np.maximum(d, -np.maximum(door, -(B + .2))), -well)
    # Ports on the top edge
    usb = np.sqrt(np.maximum(np.abs(F.X) - .30, 0) ** 2 + (F.Z + .12) ** 2) - .16
    d = np.maximum(d, -np.maximum(usb, 3.1 - F.Y))
    pairhole = np.sqrt((F.X + .86) ** 2 + (F.Z + .12) ** 2) - .215
    d = np.maximum(d, -np.maximum(pairhole, 3.55 - F.Y))
    # Two materials: smooth face, textured back
    o = F.mesh("shell", d, shell, root); o.data.materials.append(grip)
    z = np.empty(len(o.data.vertices) * 3, np.float32); o.data.vertices.foreach_get("co", z); z = z.reshape(-1, 3)[:, 2]
    fz = np.array([z[list(p.vertices)].mean() for p in o.data.polygons])
    o.data.polygons.foreach_set("material_index", (fz < -.35).astype(np.int32)); o.data.update()
    # Bumpers follow the body, a hair proud of it
    F.mesh("bumpers", np.maximum(B - .025, np.maximum(bump_zone, -(B + .45))), gloss, root)
    # Triggers
    ax = np.abs(F.X)
    fy = F.Y + .05 * (ax - 4.4) ** 2   # sweeps back toward the outside, curls at the tip
    tr = np.sqrt(np.maximum(ax - 4.45 - .55, 3.9 - .1 - ax).clip(0) ** 2 + ((fy - 2.75) / 1.5) ** 2 * .81 + ((F.Z + 1.35) / 1.0) ** 2 * .81) - .9
    tr = smax(tr, -(np.sqrt((fy - 4.75) ** 2 + (F.Z + 3.0) ** 2) - 1.75), .25)
    trig = {}
    for side, s in (("LT", -1), ("RT", 1)):
        trig[side] = F.mesh(side, np.maximum(tr, -s * F.X), rubber, root)
    # Door
    dd = np.maximum(np.maximum(B, box(F, (0, .75, -2.4), (3.10, 1.90, 1.6), .26)), -(B + .17))
    rib = np.maximum(np.abs((F.Y - 2.25)) - .30, np.abs(F.X) - .8)
    dd = np.maximum(dd, -np.maximum(np.maximum(rib, -(B + .06)), .06 - np.abs(((F.Y * 6) % 1) - .5) * .33))
    doorpivot = empty("door", root); F.mesh("door_mesh", dd, grip, doorpivot)
    # Bay contacts
    for sx in (-1, 1):
        for sy in (-1, 1):
            r = rbox("tab", (.06, .7, .7), .02, metal, root, (sx * 2.70, .75 + sy * .75, -1.25))
    rbox("divider", (4.4, .05, .22), .02, dark, root, (0, .75, -.32))
    # Sticks
    sticks = {}
    for nm, p in (("LS", LS), ("RS", RS)):
        e = empty(nm, root, (*p, .35))
        lathe(nm + "_dome", [(0, .62), (.5, .58), (.95, .38), (1.25, .02), (1.3, -.3)], gloss, e)
        lathe(nm + "_stem", [(.42, .4), (.42, 1.5)], dark, e)
        cap = [(0, 1.60), (.45, 1.61), (.66, 1.66), (.76, 1.75), (.83, 1.80), (.93, 1.80), (.985, 1.74), (.985, 1.58), (.93, 1.50), (.4, 1.44)]
        lathe(nm + "_cap", cap, rubber, e, n=96)
        for i in range(44):
            a = i / 44 * math.tau
            rbox("knurl", (.05, .035, .16), .012, rubber, e, (.99 * math.cos(a), .99 * math.sin(a), 1.66), 1).rotation_euler.z = a
        sticks[nm] = e
    # Directional pad: faceted dish with a raised cross
    f2 = Field((-1.6, -1.6, -.6), (1.6, 1.6, .8), .03)
    rr = np.sqrt(f2.X ** 2 + f2.Y ** 2)
    dish = np.maximum(rr - 1.28, np.maximum(f2.Z - (.06 + .13 * rr ** 2), -.5 - f2.Z))
    cr = np.minimum(np.maximum(np.abs(f2.X) - .37, np.abs(f2.Y) - 1.22), np.maximum(np.abs(f2.Y) - .37, np.abs(f2.X) - 1.22))
    cr = np.maximum(smax(cr, rr - 1.25, .08), np.maximum(f2.Z - (.30 + .05 * rr ** 2), -.5 - f2.Z))
    dpad = empty("dpad", root, (*DP, 1.20)); f2.mesh("dpad_mesh", smin(dish, cr, .05), gloss, dpad)
    # Face buttons
    buttons = {}
    for nm, (dx, dy), c in (("A", (0, -1), (.12, .85, .16)), ("B", (1, 0), (1, .07, .05)), ("X", (-1, 0), (.05, .30, 1)), ("Y", (0, 1), (1, .62, .02))):
        e = empty(nm, root, (FB[0] + dx * 1.13, FB[1] + dy * 1.13, 1.18))
        lathe(nm + "_btn", [(0, .50), (.25, .485), (.42, .44), (.50, .36), (.53, .25), (.53, -.4)], gloss, e)
        text(nm, .62, mat("ink" + nm, c, .4, emit=c, power=2.2), e, (0, 0, .497), depth=.014, font="/System/Library/Fonts/Avenir Next.ttc")
        lathe(nm + "_rim", [(.54, .30), (.60, .26), (.60, -.1)], dark, e)
        buttons[nm] = e
    # Guide button and system buttons
    glow = mat("guide", (.7, .7, .7), .3, emit=(1, .97, .92), power=0)
    gz = 1.44
    e = empty("guide", root, (*GUIDE, gz - .02))
    lathe("guide_disc", [(0, .10), (.4, .09), (.52, .05), (.56, -.1)], glow, e)
    lathe("guide_ring", [(.57, .04), (.63, .07), (.69, .02), (.69, -.2)], gloss, e)
    for a in (math.pi / 4, -math.pi / 4):  # engraved cross, the player-facing cue for this button
        rbox("mark", (.78, .075, .03), .012, dark, e, (0, 0, .092), 2).rotation_euler.z = a
    for nm, x, y in (("view", -1.12, 1.45), ("menu", 1.12, 1.45), ("share", 0, 1.05)):
        q = empty(nm, root, (x, y, 1.50))
        if nm == "share": rbox("share_btn", (.62, .30, .18), .08, rubber, q)
        else: lathe(nm + "_b", [(0, .10), (.22, .09), (.28, .03), (.29, -.2)], rubber, q)
        w = mat("inkw", (.7, .7, .7), .5, emit=(1, 1, 1), power=.35)
        if nm == "menu":
            for k in (-1, 0, 1): rbox("bar", (.24, .028, .01), .004, w, q, (0, k * .075, .10), 1)
        if nm == "view":
            for k in (0, 1): rbox("sq", (.15, .12, .01), .004, w if k else dark, q, (.04 - k * .07, -.03 + k * .06, .10 + k * .004), 1)
    # Pair button and port detail
    pb = empty("pair", root, (-.86, 3.62, -.12))
    lathe("pair_btn", [(0, .22), (.13, .215), (.18, .18), (.185, -.2)], mat("pairb", (.16, .16, .17), .3), pb).rotation_euler.x = -math.pi / 2
    rbox("tongue", (.42, .4, .06), .02, mat("tongue", (.02, .02, .02), .4), root, (0, 3.5, -.12), 2)
    rbox("sleeve", (.95, .02, .40), .01, dark, root, (0, 3.12, -.12), 1)
    return dict(root=root, door=doorpivot, guide=glow, pair=pb, buttons=buttons, sticks=sticks, trig=trig, dpad=dpad)

def battery(parent=None, name="AA", hue=(1.0, .23, .02)):
    e = empty(name, parent)   # axis along X, positive end at +X
    sleeve = mat("sleeve_dark", (.012, .012, .016), .25, .3, coat=.8); band = mat("sleeve_hot", hue, .28, .5, coat=.8)
    steel = mat("steel", (.75, .75, .76), .2, 1)
    r = .70
    parts = [lathe("cell", [(r - .02, -2.42), (r, -2.38), (r, 1.05)], sleeve, e), lathe("band", [(r, 1.05), (r, 2.18), (r - .03, 2.22)], band, e),
             lathe("cap", [(r - .03, 2.22), (.5, 2.23), (.28, 2.23), (.275, 2.40), (.24, 2.43), (0, 2.43)], steel, e),
             lathe("base", [(0, -2.45), (.6, -2.45), (r - .02, -2.42)], steel, e)]
    for p in parts: p.rotation_euler.y = math.pi / 2
    white = mat("bat_white", (.85, .82, .76), .4)
    text("AA", .75, white, e, (-.35, 0, r + .002), depth=.002, font="/System/Library/Fonts/Avenir Next.ttc")
    text("+", .8, white, e, (1.62, 0, r + .002), depth=.002)
    text("1.5V", .32, white, e, (-1.6, 0, r + .002), depth=.002)
    return e

def carton(parent=None):
    """Matte black carton with an orange tray. Lid and tray are separate."""
    root = empty("carton", parent)
    ink = mat("card", (.013, .012, .018), .5, coat=.15); inner = mat("card_in", (.9, .16, .015), .6)
    hot = mat("foil_hot", ORANGE, .3, emit=ORANGE, power=3.2); cold = mat("foil_cold", BLUE, .3, emit=BLUE, power=3.2)
    chalk = mat("foil_chalk", CHALK, .4, emit=CHALK, power=.75)
    W, D, H, t = 19.0, 17.0, 8.2, .25
    def shell(name, w, d, h, m, p, z, up):
        for nm, s, l in (("a", (w, t, h), (0, d / 2 - t / 2, h / 2)), ("b", (w, t, h), (0, -d / 2 + t / 2, h / 2)),
                         ("c", (t, d, h), (w / 2 - t / 2, 0, h / 2)), ("d", (t, d, h), (-w / 2 + t / 2, 0, h / 2)),
                         ("e", (w, d, t), (0, 0, h - t / 2 if up else t / 2))):
            rbox(name + nm, s, .06, m, p, (l[0], l[1], l[2] + z), 2)
    base = empty("base", root); shell("base", W - .7, D - .7, H - .4, ink, base, 0, False)
    rbox("tray", (W - 1.3, D - 1.3, .3), .1, inner, base, (0, 0, 3.0))
    for x, y, w, d in ((0, 7.1, 17, 1.2), (0, -7.1, 17, 1.2), (-8.4, 0, .9, 15), (8.4, 0, .9, 15)):
        rbox("pad", (w, d, 3.4), .25, inner, base, (x, y, 4.7))
    lid = empty("lid", root); shell("lid", W, D, H, ink, lid, .12, True)
    # Lid art: a hoop in two rim lights, and plain lettering
    zt = H + .13
    for a0, a1, m in ((.12, 3.02, hot), (3.26, 6.16, cold)):
        n = 80; v, f = [], []
        for i in range(n + 1):
            a = a0 + (a1 - a0) * i / n
            for r in (4.55, 4.85): v.append((r * math.cos(a), r * math.sin(a) + .9, zt))
        for i in range(n): f.append((2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2))
        obj("hoop", v, f, m, lid, False)
    text("WIRELESS CONTROLLER", .95, chalk, lid, (0, -6.3, zt), depth=.004, space=1.25, font="/System/Library/Fonts/Avenir Next Condensed.ttc")
    text("WIRELESS CONTROLLER", 1.05, chalk, lid, (0, -D / 2 - .012, 4.6), (math.pi / 2, 0, 0), .004, space=1.3, font="/System/Library/Fonts/Avenir Next Condensed.ttc")
    for z, m, x in ((1.6, hot, -4.6), (1.6, cold, 4.6)):
        rbox("bar", (9.0, .03, .16), .01, m, lid, (x, -D / 2 - .01, z), 1)
    return dict(root=root, lid=lid, base=base)

def macbook(parent=None, screen=None):
    root = empty("macbook", parent)
    alu = mat("alu", (.055, .058, .068), .33, .95); key = mat("keycap", (.008, .008, .009), .5); black = mat("bezel", (.003, .003, .004), .12, coat=.5)
    W, D = 31.3, 22.1
    rbox("deck", (W, D, 1.05), .32, alu, root, (0, 0, .55), 5)
    rbox("kbwell", (27.6, 11.2, .02), .009, key, root, (0, 3.6, 1.075), 1)
    rows = [(14, 5 * 1.86 - .1), (14, 0), (14, 0), (13, 0), (12, 0), (11, 0)]
    legend = mat("legend", (.8, .8, .8), .5, emit=(1, .97, .9), power=.5)
    y = 8.35
    for r, (n, _) in enumerate(rows):
        h = 1.2 if r == 0 else 1.62; w = 27.1 / n
        if r == 5:
            xs = [(-12.6, 1.6), (-10.8, 1.6), (-9.0, 1.6), (-6.95, 2.1), (-.85, 9.8), (5.3, 2.1), (7.3, 1.6), (9.1, 1.6), (10.9, 1.6), (12.7, 1.6)]
        else: xs = [(-13.55 + w * (i + .5), w - .27) for i in range(n)]
        for x, kw in xs:
            rbox("key", (kw, h, .12), .05, key, root, (x, y, 1.13), 2)
            if kw < 2.2: rbox("leg", (.28, .28, .004), .001, legend, root, (x, y, 1.193), 1)
        y -= h + .27
    rbox("trackpad", (13.0, 7.6, .02), .009, mat("pad", (.06, .063, .073), .22, .9), root, (0, -6.6, 1.075), 1)
    hinge = empty("hinge", root, (0, D / 2 - .35, 1.0))
    rbox("lidback", (W, 21.6, .46), .2, alu, hinge, (0, -10.8, .28), 4)      # closed pose; opens around X
    rbox("glass", (W - .3, 21.2, .03), .012, black, hinge, (0, -10.8, .045), 2)
    w, h = 30.0, 18.75
    y0 = -10.75
    v = [(-w / 2, y0 + h / 2, .022), (w / 2, y0 + h / 2, .022), (w / 2, y0 - h / 2, .022), (-w / 2, y0 - h / 2, .022)]
    s = obj("screen", v, [(0, 1, 2, 3)], screen or black, hinge, False)
    uv = s.data.uv_layers.new(name="uv")
    for i, c in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))): uv.data[i].uv = c
    rbox("notch", (3.4, .62, .02), .009, black, hinge, (0, y0 - h / 2 + .30, .012), 1)
    return dict(root=root, hinge=hinge, screen=s)

# ---------- stage ----------
def area(name, loc, target, size, power, color=(1, 1, 1), shape=None):
    l = bpy.data.lights.new(name, "AREA"); l.energy = power; l.color = color
    l.shape = "RECTANGLE"; l.use_shadow = True; l.size, l.size_y = size if isinstance(size, tuple) else (size, size)
    o = bpy.data.objects.new(name, l); bpy.context.collection.objects.link(o); o.location = loc; o.visible_camera = False
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler(); return o

def court(parent=None):
    """Lacquered dark hardwood with painted lines."""
    m = bpy.data.materials.new("floor"); m.use_nodes = True; nt = m.node_tree; N = nt.nodes.new; L = nt.links.new
    b = nt.nodes["Principled BSDF"]; tc = N("ShaderNodeTexCoord")
    br = N("ShaderNodeTexBrick"); br.inputs["Scale"].default_value = 1
    br.inputs["Brick Width"].default_value = 60; br.inputs["Row Height"].default_value = 5.2; br.inputs["Mortar Size"].default_value = .05
    br.inputs["Color1"].default_value = (.030, .017, .011, 1); br.inputs["Color2"].default_value = (.017, .010, .008, 1); br.inputs["Mortar"].default_value = (.002, .002, .002, 1)
    L(tc.outputs["Object"], br.inputs["Vector"])
    mp = N("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (.05, 1.3, 1); L(tc.outputs["Object"], mp.inputs["Vector"])
    nz = N("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = .9; nz.inputs["Detail"].default_value = 8; L(mp.outputs["Vector"], nz.inputs["Vector"])
    mx = N("ShaderNodeMix"); mx.data_type = "RGBA"; mx.blend_type = "MULTIPLY"; mx.inputs["Factor"].default_value = .8
    L(br.outputs["Color"], mx.inputs["A"]); L(nz.outputs["Color"], mx.inputs["B"]); L(mx.outputs["Result"], b.inputs["Base Color"])
    sm = N("ShaderNodeTexNoise"); sm.inputs["Scale"].default_value = .06; sm.inputs["Detail"].default_value = 6; L(tc.outputs["Object"], sm.inputs["Vector"])
    rp = N("ShaderNodeMapRange"); rp.inputs["From Min"].default_value = .35; rp.inputs["From Max"].default_value = .7; rp.inputs["To Min"].default_value = .10; rp.inputs["To Max"].default_value = .30
    L(sm.outputs["Fac"], rp.inputs["Value"]); L(rp.outputs["Result"], b.inputs["Roughness"])
    bp = N("ShaderNodeBump"); bp.inputs["Strength"].default_value = .05; L(br.outputs["Fac"], bp.inputs["Height"]); L(bp.outputs["Normal"], b.inputs["Normal"])
    s = 900
    f = obj("floor", [(-s, -s, 0), (s, -s, 0), (s, s, 0), (-s, s, 0)], [(0, 1, 2, 3)], m, parent, False)
    paint = mat("paint", (.42, .38, .32), .3); hot = mat("paint_hot", ORANGE, .35, emit=ORANGE, power=.10)
    def ring(r, w, mm, z=.02):
        n = 160; v, q = [], []
        for i in range(n):
            a = i / n * math.tau
            v += [((r - w / 2) * math.cos(a), (r - w / 2) * math.sin(a), z), ((r + w / 2) * math.cos(a), (r + w / 2) * math.sin(a), z)]
        for i in range(n): j = (i + 1) % n; q.append((2 * i, 2 * i + 1, 2 * j + 1, 2 * j))
        obj("ring", v, q, mm, parent, False)
    ring(42, 1.6, paint); ring(46, .8, hot)
    for y0, y1, x0, x1 in ((-.8, .8, -700, -42), (-.8, .8, 42, 700)):
        obj("line", [(x0, y0, .02), (x1, y0, .02), (x1, y1, .02), (x0, y1, .02)], [(0, 1, 2, 3)], paint, parent, False)
    return f

def crowd(seed=4, n=420):
    """Out-of-focus phone lights and bulbs far behind the product."""
    rng = np.random.default_rng(seed); out = []
    for i in range(n):
        a = rng.uniform(.12, math.pi - .12); r = rng.uniform(420, 700); z = rng.uniform(25, 230)
        warm = rng.random(); c = CHALK if warm < .45 else ORANGE if warm < .75 else BLUE
        k = int(rng.integers(0, 6)); nm = f"bulb{k}_{'whb'[(warm >= .45) + (warm >= .75)]}"
        m = mat(nm, (0, 0, 0), 1, emit=c, power=30)
        s = rng.uniform(.5, 1.5); x, y = r * math.cos(a), r * math.sin(a)
        out.append(obj("bulb", [(x - s, y, z - s), (x + s, y, z - s), (x + s, y, z + s), (x - s, y, z + s)], [(0, 1, 2, 3)], m, None, False))
    return out
