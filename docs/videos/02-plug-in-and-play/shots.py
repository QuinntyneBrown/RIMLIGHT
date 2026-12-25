"""Product shots. blender -b --python shots.py -- <shot|all> [--step N] [--samples N] [--scale PCT]"""
import sys, os, math, random, bpy
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import models as M
from mathutils import Vector, Euler
WORK = os.path.abspath(os.path.join(HERE, "../../../.cache/video/02-plug-in-and-play"))
FPS = 30; R = math.radians
args = sys.argv[sys.argv.index("--") + 1:]
opt = lambda k, d: int(args[args.index(k) + 1]) if k in args else d

def clamp(x): return max(0., min(1., x))
def ease(t, a, b): x = clamp((t - a) / (b - a)); return x * x * x * (x * (x * 6 - 15) + 10)
def out(t, a, b): x = clamp((t - a) / (b - a)); return 1 - (1 - x) ** 4
def back(t, a, b): x = clamp((t - a) / (b - a)) - 1; return 1 + 2.4 * x ** 3 + 1.4 * x ** 2
def lin(t, a, b): return clamp((t - a) / (b - a))
def mix(a, b, k): return tuple(p + (q - p) * k for p, q in zip(a, b)) if isinstance(a, tuple) else a + (b - a) * k
def path(k, *pts):
    """Catmull-Rom through camera points."""
    n = len(pts) - 1; i = min(int(k * n), n - 1); u = k * n - i
    p = [pts[max(0, min(n, i + j))] for j in (-1, 0, 1, 2)]
    return tuple(.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (-a + 3 * b - 3 * c + d) * u ** 3) for a, b, c, d in zip(*p))
def flash(t): return 1. if (t * 3.4) % 1 < .5 else .04   # the pairing blink

class Stage:
    def __init__(s, floor=True, crowd=True):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        for t in (bpy.data.materials, bpy.data.meshes):
            for x in list(t): t.remove(x)
        s.sc = sc = bpy.context.scene; sc.render.engine = "CYCLES"
        p = bpy.context.preferences.addons["cycles"].preferences; p.compute_device_type = "METAL"; p.get_devices()
        for d in p.devices: d.use = d.type == "METAL"
        c = sc.cycles; c.device = "GPU"; c.samples = opt("--samples", 40); c.use_denoising = True; c.denoiser = "OPENIMAGEDENOISE"; c.denoising_use_gpu = True
        c.max_bounces = 6; c.sample_clamp_indirect = 4; c.caustics_reflective = c.caustics_refractive = False; c.use_animated_seed = True
        sc.render.use_persistent_data = True; sc.render.use_motion_blur = True; sc.render.motion_blur_shutter = .45
        sc.render.resolution_x, sc.render.resolution_y = 1920, 1080; sc.render.resolution_percentage = opt("--scale", 100)
        sc.render.fps = FPS; sc.render.image_settings.file_format = "JPEG"; sc.render.image_settings.quality = 96
        sc.view_settings.view_transform = "AgX"; sc.view_settings.look = "AgX - Medium High Contrast"
        w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True
        w.node_tree.nodes["Background"].inputs[0].default_value = (.004, .005, .012, 1)
        cam = bpy.data.cameras.new("cam"); s.cam = bpy.data.objects.new("cam", cam); sc.collection.objects.link(s.cam); sc.camera = s.cam
        cam.clip_end = 5000; cam.dof.use_dof = True; cam.dof.aperture_blades = 7; s.lights = {}
        s.floor = M.court() if floor else None; s.bulbs = M.crowd() if crowd else []
    def light(s, name, loc, target, size, power, color=(1, 1, 1), floor=False):
        o = M.area(name, loc, target, size, power, color); s.lights[name] = (o, power)
        if not floor and s.floor:   # keep strip reflections off the lacquer
            c = bpy.data.collections.new("not_" + name); c.objects.link(s.floor)
            o.light_linking.receiver_collection = c
            c.collection_objects[0].light_linking.link_state = "EXCLUDE"
        return o
    def rims(s, at=(0, 0, 8), k=1.0, spread=34):
        x, y, z = at
        s.light("hot", (x - spread, y + 20, z + 5), at, (9, 36), 46000 * k, M.ORANGE)
        s.light("cold", (x + spread, y + 18, z + 5), at, (9, 36), 46000 * k, M.BLUE)
        s.light("key", (x - 6, y - 15, z + 30), at, (30, 15), 15000 * k, (1, .95, .88))
        s.light("pool_hot", (x - 60, y + 30, 40), (x - 30, y + 10, 0), 30, 26000, M.ORANGE, True)
        s.light("pool_cold", (x + 60, y + 30, 40), (x + 30, y + 10, 0), 30, 26000, M.BLUE, True)
    def aim(s, loc, tgt, lens=70, fstop=2.8, focus=None, roll=0):
        q = (Vector(tgt) - Vector(loc)).to_track_quat("-Z", "Y"); s.cam.location = loc
        e = q.to_euler("XYZ", s.cam.rotation_euler); e.rotate_axis("Z", roll); s.cam.rotation_euler = e
        s.cam.data.lens = lens; s.cam.data.dof.focus_distance = (Vector(focus or tgt) - Vector(loc)).length
        s.cam.data.dof.aperture_fstop = fstop / 100 * 1.0   # centimetre scene
    def lamp(s, name, k): s.lights[name][0].data.energy = s.lights[name][1] * k
    def twinkle(s, t, k=1):
        for m in bpy.data.materials:
            if m.name.startswith("bulb"):
                i = int(m.name[4]); m.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = k * (26 + 24 * math.sin(t * (1.1 + i * .37) + i * 2.1))

def emit(m, k): m.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = k
def put(o, loc=None, rot=None, order=None):
    if loc is not None: o.location = loc
    if rot is not None: o.rotation_euler = Euler([R(a) for a in rot])

def render(name, frames, st, fn, moving):
    d = f"{WORK}/clips/3d-{name}"; os.makedirs(d, exist_ok=True)
    movers = [st.cam] + moving
    # Bake transforms so motion blur sees true velocity; light values are stepped per frame.
    for f in range(-1, frames + 1):
        fn(f / FPS)
        for o in movers:
            o.keyframe_insert("location", frame=f + 1); o.keyframe_insert("rotation_euler", frame=f + 1)
        st.cam.data.keyframe_insert("lens", frame=f + 1)
        st.cam.data.dof.keyframe_insert("focus_distance", frame=f + 1); st.cam.data.dof.keyframe_insert("aperture_fstop", frame=f + 1)
    fmt = st.sc.render.image_settings.file_format; ext = "png" if fmt == "PNG" else "jpg"
    for f in range(0, frames, opt("--step", 1)):
        fp = f"{d}/{f:04d}.{ext}"
        if os.path.exists(fp) and "--redo" not in args: continue
        st.sc.frame_set(f + 1); fn(f / FPS); st.sc.render.filepath = fp
        bpy.ops.render.render(write_still=True)
    print("SHOT", name, frames, flush=True)

# ---------------- shots ----------------
def cold():
    st = Stage(); C = M.carton(); st.rims((0, 0, 5), .9, 44)
    top = st.light("spot", (0, 0, 120), (0, 0, 0), 14, 150000, (1, .93, .82), True); top.data.spread = R(38)
    foils = [bpy.data.materials[n] for n in ("foil_hot", "foil_cold", "foil_chalk")]
    def fn(t):
        k = t / 7.5; st.twinkle(t, .25 + .75 * ease(t, .2, 2))
        st.aim(path(k, (-34, -210, 9), (-24, -150, 10), (-15, -98, 13), (-9, -66, 17)), (0, 0, mix(12, 5.4, k)), 60, 2.2, (0, -8, 4))
        a, b, c = out(t, 1.2, 1.5), out(t, 2.45, 2.75), out(t, 4.35, 4.55)
        for n, v in (("hot", a), ("pool_hot", a), ("cold", b), ("pool_cold", b), ("key", .5 * c), ("spot", c * (1 if not 4.6 < t < 4.68 else .25))): st.lamp(n, v)
        for f, v in zip(foils, (3.2 * a, 3.2 * b, .15 + .7 * c)): emit(f, v)
    return st, fn, []

def lid():
    st = Stage(); C = M.carton(); G = M.controller(C["root"]); st.rims((0, 0, 8), 1.0, 44)
    top = st.light("spot", (0, 0, 120), (0, 0, 0), 14, 26000, (1, .93, .82), True); top.data.spread = R(38); st.lamp("key", .42)
    g = bpy.data.lights.new("glow", "POINT"); g.color = (1, .55, .2); g.shadow_soft_size = 3; go = bpy.data.objects.new("glow", g); bpy.context.collection.objects.link(go); go.location = (0, 0, 6.5)
    put(G["root"], (0, .4, 5.6), (0, 0, 0))
    cells = [M.battery(None, f"b{i}") for i in (0, 1)]
    for i, b in enumerate(cells): put(b, (0, -5.6, 4.1 + i * 0 ), (0, 0, 0)); b.location.x = -3 + 6 * i
    def fn(t):
        k = ease(t, -.6, 3.6); st.twinkle(t + 7.5)
        st.aim(mix((-34, -52, 23), (-18, -46, 37), k), mix((0, 0, 6), (0, 0, 9), k), 58, 3.2, (0, -4, 8))
        u = ease(t, .95, 2.6)
        put(C["lid"], (6 * u, 30 * u * u, 34 * u), (-34 * u, 10 * u, 0)); g.energy = 2600 * out(t, 1.0, 1.7)
        put(G["root"], (0, .4, 5.6 + 4.5 * ease(t, 2.2, 4.2)), (14 * ease(t, 2.2, 4), 0, 0))
    return st, fn, [C["lid"], G["root"]]

def rise():
    st = Stage(); C = M.carton(); G = M.controller(); st.rims((0, 0, 24), 1.05, 36)
    g = bpy.data.lights.new("glow", "POINT"); g.color = (1, .5, .16); g.energy = 5200; g.shadow_soft_size = 3; go = bpy.data.objects.new("glow", g); bpy.context.collection.objects.link(go); go.location = (0, 0, 7)
    C["lid"].location = (0, 0, 900)
    cells = [M.battery(None, f"b{i}") for i in (0, 1)]
    def fn(t):
        st.twinkle(t + 10.6); k = t / 6.9
        st.aim(path(k, (-20, -50, 26), (-6, -52, 27), (9, -50, 28), (17, -47, 30)), (mix(0, 2.6, ease(t, 1.7, 3)), 0, mix(20, 25, ease(t, 0, 1.6))), 68, 3.4, (0, -2, 25))
        u = out(t, -.4, 1.9); bob = .35 * math.sin(t * 1.7)
        x = -4.2 * ease(t, 1.5, 2.9)
        put(G["root"], (x, 0, mix(9, 25, u) + bob), (mix(20, 62, u), 0, mix(-150, 0, u) + 10 * math.sin(t * .8)))
        for i, b in enumerate(cells):
            v = back(t, 1.75 + i * .22, 3.0 + i * .22); s = 1 if i else -1
            put(b, (mix(3 + 2 * s, 11.2, v), mix(-4, -5, v), mix(4.2, 26.6 - 3.8 * i, v) + .4 * math.sin(t * 1.5 + i * 2)), (mix(0, 78, v) + 14 * math.sin(t + i), -12 + 10 * i, 14 - 8 * i))
    return st, fn, [G["root"]] + cells

def batteries():
    st = Stage(); G = M.controller(); st.rims((0, 0, 22), 1.25, 34); st.light("fill", (0, -44, 34), (0, 0, 22), (26, 12), 9000, (1, .96, .9))
    cells = [M.battery(G["root"], f"b{i}") for i in (0, 1)]
    ink = M.mat("bay_ink", (.8, .76, .7), .5, emit=(1, .93, .82), power=.5)
    for i, s in enumerate((1, -1)):    # polarity marks moulded beside each cell
        for q, c in ((1, "+"), (-1, "–")):
            M.text(c, .62, ink, G["root"], (s * q * 2.92, .75 + (1 if i == 0 else -1) * .77, -1.78), (math.pi, 0, 0), .01)
    def fn(t):
        st.twinkle(t + 20); f = ease(t, .15, 1.35)
        put(G["root"], (0, 0, 22 + .25 * math.sin(t * 1.3)), (mix(62, 242, f), 0, mix(-4, 5, lin(t, 1, 10))))
        z = ease(t, 2.6, 4.4) - .55 * ease(t, 7.3, 8.6)
        st.aim(mix((-7, -47, 29), (5, -30, 32), z), mix((0, 0, 21.6), (0, 0, 22.4), z), 62, 4.2, (0, -1.6, 22.5))
        s1 = ease(t, 1.55, 2.05); l1 = ease(t, 1.95, 2.8); s2 = 1 - ease(t, 8.45, 8.85); l2 = 1 - ease(t, 7.5, 8.5)
        a, b = (s1, l1) if t < 5 else (s2, l2)
        put(G["door"], (-9 * b * b, 1.1 * a + 5 * b, -8.5 * b), (0, 46 * b, -30 * b))
        seat = .32 * ease(t, 7.5, 8.2)    # settle below the door as it closes
        for i, c in enumerate(cells):
            v = ease(t, 3.1 + i * 1.25, 4.25 + i * 1.25); y = .75 + (.77 if i == 0 else -.77)
            drop = back(t, 3.95 + i * 1.25, 4.4 + i * 1.25)
            put(c, (mix(11 * (1 if i == 0 else -1), 0, v), mix(y + 3, y, v), mix(mix(-11, -4.4, v), -1.12, drop) + seat), (180 + mix(120, 0, v), 0, (0 if i == 0 else 180) + mix(35, 0, v)))
    return st, fn, [G["root"], G["door"]] + cells

def power():
    st = Stage(); G = M.controller(); st.rims((0, 0, 20), .75, 34)
    p = bpy.data.lights.new("g", "POINT"); p.color = (1, .97, .92); p.shadow_soft_size = .4; po = bpy.data.objects.new("g", p); G["root"].users_collection[0].objects.link(po); po.parent = G["root"]; po.location = (0, 2.75, 2.7)
    def fn(t):
        st.twinkle(t + 30); k = ease(t, -.3, 4.6)
        put(G["root"], (0, 0, 20 + .2 * math.sin(t * 1.4)), (52, 0, mix(-16, 3, k)))
        st.aim(mix((-9, -40, 30), (1, -20, 27.5), k), mix((0, 0, 20.4), (0, 1.4, 22.1), k), 66, 3.6, (0, 1.2, 22.6))
        o = 0 if t < 2.75 else (.45 if 2.82 < t < 2.9 else 1); emit(G["guide"], 11 * o * (1 - .25 * math.exp(-(t - 2.9) * 3) if t > 2.9 else 1)); p.energy = 900 * o
        press = ease(t, 1.5, 1.75) - ease(t, 3.3, 3.5); bpy.data.objects["guide"].location.z = 1.42 - .10 * press
        for n in ("hot", "cold"): st.lamp(n, .55 + .75 * out(t, 2.8, 3.2) * o)
    return st, fn, [G["root"], bpy.data.objects["guide"]]

def pair():
    st = Stage(); G = M.controller(); st.rims((0, 0, 20), 1.0, 34); st.light("edge", (-16, 26, 34), (0, 3, 20), (22, 8), 9000, (1, .95, .88)); st.light('front', (7, -40, 27), (0, -3, 21), (16, 5), 7000, (1, .95, .88))
    emit(G["guide"], 9)
    def fn(t):
        st.twinkle(t + 35); k = ease(t, -.2, 4.6)
        put(G["root"], (0, 0, 20), (mix(4, 20, k), 0, 180 + mix(28, 4, k)))
        st.aim(mix((12, -36, 29), (1.5, -15.5, 25.2), k), mix((0, -1, 19.8), (.45, -3.2, 21.35), k), 76, 5.2, (.8, -3.6, 21.3))
        press = ease(t, 4.7, 4.95) - ease(t, 6.7, 6.85)
        G["pair"].location = (-.86, 3.62 - .11 * press, -.12); emit(G["guide"], 9 if t < 6.3 else 11 * flash(t))
    return st, fn, [G["root"], G["pair"]]

def desk(st, tex, spread=60):
    mb = M.macbook(None, M.image_mat("scr", f"{WORK}/{tex}", 1.25)); G = M.controller()
    put(mb["root"], (0, 24, 0)); st.rims((0, 14, 9), 1.5, spread); return mb, G

def search():
    st = Stage(); mb, G = desk(st, "tex-desk.png"); scr = bpy.data.materials["scr"]
    def fn(t):
        st.twinkle(t + 41.9); k = ease(t, -.3, 5.8); b = flash(t + 6.875)
        put(G["root"], (0, -7, 7.5 + .2 * math.sin(t * 1.5)), (58, 0, mix(-14, 4, k)))
        op = ease(t, 2.0, 4.9); put(mb["hinge"], None, (-108 * op, 0, 0)); emit(scr, 1.25 * ease(t, 3.0, 4.2))
        st.aim(mix((-20, -52, 17), (-4, -58, 21), k), mix((0, -4, 8), (0, 6, 11), k), 56, 3.0, mix((0, -8, 8), (0, -6, 9), k))
        emit(G["guide"], 11 * b)
    return st, fn, [G["root"], mb["hinge"]]

def push():
    st = Stage(); mb, G = desk(st, "tex-desk.png"); put(mb["hinge"], None, (-108, 0, 0))
    def fn(t):
        st.twinkle(t + 47.5); k = ease(t, -.5, 2.35)
        put(G["root"], (0, mix(-7, -24, ease(t, 0, 1.5)), mix(7.5, 2, ease(t, 0, 1.5))), (58, 0, 4)); emit(G["guide"], 11 * flash(t + 12.5))
        bpy.context.view_layer.update(); m = mb["hinge"].matrix_world; c = m @ Vector((0, -10.75, .022)); n = (m.to_3x3() @ Vector((0, 0, -1))).normalized()
        end = c - n * 31.4 if n.y > 0 else c + n * 31.4
        st.aim(mix((-4, -58, 21), tuple(end), k), mix((0, 6, 11), tuple(c), k), mix(56, 38, k), mix(3.0, 9, k))
    return st, fn, [G["root"]]

def linked():
    st = Stage(); mb, G = desk(st, "tex-conn.png"); put(mb["hinge"], None, (-108, 0, 0))
    def fn(t):
        st.twinkle(t + 60); k = t / 5; on = t > 2.62
        put(G["root"], (3, -6, 7.6 + .2 * math.sin(t * 1.4)), (56, 0, mix(10, -6, k)))
        st.aim(path(k, (22, -44, 13), (14, -50, 16), (4, -54, 18)), (1, 4, 10.5), 52, 3.0, (3, -7, 8.6))
        emit(G["guide"], 12 if on else 11 * flash(t)); s = 1 + 1.6 * math.exp(-max(0, t - 2.62) * 2.2) if on else .55
        for n in ("hot", "cold", "pool_hot", "pool_cold"): st.lamp(n, s)
    return st, fn, [G["root"]]

def final():
    st = Stage(); G = M.controller(); st.rims((0, 0, 14), 1.25, 38); emit(G["guide"], 11)
    def fn(t):
        st.twinkle(t + 127.5, .42); k = 1 - (1 - t / 10) ** 2
        put(G["root"], (0, 0, 12.5 + .3 * math.sin(t * 1.1)), (60, 0, mix(-26, 0, out(t, 0, 4)) + 2.5 * math.sin(t * .7)))
        st.aim(mix((-10, -48, 13), (0, -60, 15), k), mix((0, 0, 14), (0, 0, 19.5), out(t, 0, 3)), 50, 2.6, (0, -3, 13))
        beat = math.exp(-((t % 1.25)) * 3.0)
        for n in ("hot", "cold"): st.lamp(n, .9 + .7 * beat)
    return st, fn, [G["root"]]

def cutout():
    """Transparent product stills for the controls section, plus projected button positions."""
    import json
    from bpy_extras.object_utils import world_to_camera_view as proj
    st = Stage(False, False); G = M.controller(); st.rims((0, 0, 0), 1.4, 34); emit(G["guide"], 9); sc = st.sc
    sc.render.film_transparent = True; sc.render.image_settings.file_format = "PNG"; sc.render.image_settings.color_mode = "RGBA"
    sc.render.resolution_x, sc.render.resolution_y = 1500, 1100; sc.cycles.samples = 128; sc.render.use_motion_blur = False
    put(G["root"], (0, 0, 0), (50, 0, 0)); st.aim((0, -44, 20), (0, -.3, .2), 70, 60)
    bpy.context.view_layer.update(); pos = {}
    for k, o in {**G["buttons"], **G["sticks"], "guide": bpy.data.objects["guide"], "dpad": G["dpad"]}.items():
        p = proj(sc, st.cam, o.matrix_world @ Vector((0, 0, 1.7 if k in G["sticks"] else .4))); pos[k] = [round(p.x, 4), round(1 - p.y, 4)]
    for k, v in (("RB", (4.4, 3.9, .6)), ("LB", (-4.4, 3.9, .6)), ("RT", (4.9, 4.2, -.9)), ("LT", (-4.9, 4.2, -.9))):
        p = proj(sc, st.cam, G["root"].matrix_world @ Vector(v)); pos[k] = [round(p.x, 4), round(1 - p.y, 4)]
    json.dump(pos, open(f"{WORK}/pad.json", "w")); os.makedirs(f"{WORK}/pad", exist_ok=True)
    def still(n): sc.render.filepath = f"{WORK}/pad/{n}.png"; bpy.ops.render.render(write_still=True)
    still("idle")
    for i, a in enumerate((0, 72, 144, 216, 288)):
        G["sticks"]["LS"].rotation_euler = (R(20) * math.sin(R(a)), R(20) * math.cos(R(a)), 0); still(f"ls{i}")
    G["sticks"]["LS"].rotation_euler = (0, 0, 0)
    for k, o in G["buttons"].items(): o.location.z -= .17; still(k); o.location.z += .17
    print("SHOT cutout", pos)

SHOTS = dict(cold=(cold, 225), lid=(lid, 94), rise=(rise, 207), batteries=(batteries, 300), power=(power, 150), pair=(pair, 207), search=(search, 169), push=(push, 75), linked=(linked, 150), final=(final, 300))
names = list(SHOTS) + ["cutout"] if args[0] == "all" else args[0].split(",")
for n in names:
    if n == "cutout": cutout(); continue
    make, frames = SHOTS[n]; st, fn, mv = make(); render(n, frames, st, fn, mv)
