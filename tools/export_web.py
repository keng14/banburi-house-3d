"""Write public/models/*.glb from banburi_house.blend: one named mesh per layer shown in the web app.

    blender model/banburi_house.blend --background --python-exit-code 1 --python tools/export_web.py
"""
import os

import bpy
from mathutils import Vector

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public", "models")
os.makedirs(OUT, exist_ok=True)
for f in os.listdir(OUT):
    os.remove(os.path.join(OUT, f))
DG = bpy.context.evaluated_depsgraph_get()
C = bpy.data.collections


def merge(layer, items, keep=lambda z: True):
    """Join evaluated objects into one mesh named `layer`. items: objects or (object, keep) pairs;
    keep(z) filters faces by the height of their centre."""
    verts, faces, mats, face_mat = [], [], [], []
    for it in items:
        o, k = it if isinstance(it, tuple) else (it, keep)
        ev = o.evaluated_get(DG)
        me = ev.to_mesh()
        base = len(verts)
        verts += [ev.matrix_world @ v.co for v in me.vertices]
        for p in me.polygons:
            if not k(sum(verts[base + i].z for i in p.vertices) / len(p.vertices)):
                continue
            m = me.materials[p.material_index] if p.material_index < len(me.materials) else None
            if m not in mats:
                mats.append(m)
            faces.append([base + i for i in p.vertices])
            face_mat.append(mats.index(m))
        ev.to_mesh_clear()
    assert faces, f"layer {layer} is empty"
    me = bpy.data.meshes.new(layer)
    me.from_pydata(verts, [], faces)
    for m in mats:
        me.materials.append(m)
    me.polygons.foreach_set("material_index", face_mat)
    ob = bpy.data.objects.new(layer, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob

def export(file, merged):
    for o in bpy.context.view_layer.objects:
        o.select_set(False)
    for o in merged:
        o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, file), export_format="GLB", use_selection=True)


def L(name):
    return [o for o in C[name].objects if o.type == "MESH"]


def cz(o):
    return sum((o.matrix_world @ Vector(c)).z for c in o.bound_box) / 8


# the .blend shows concrete at 25% opacity so rebar is visible; the web app does that itself
for n in ("S_Column", "S_Beam", "S_PileCap", "Concrete", "StairConcrete"):
    next(x for x in bpy.data.materials[n].node_tree.nodes if x.type == "BSDF_PRINCIPLED").inputs["Alpha"].default_value = 1.0

# levels: slabs +0.20 / +3.20 / +6.20 and the rear roof strip +9.35; the splits below sit between them or at beam tops
import math

tn = math.tan(math.radians(10))
LEVEL_Z = [(0.0, 3.2), (3.2, 6.2), (6.2, 9.4)]   # level 4 = roof, from 9.4 up
level = lambda z: 1 if z < 3.2 else 2 if z < 6.2 else 3 if z < 9.4 else 4
slabs = L("S_Slabs_Stairs")
STAIR_HOUSE = {"Stair_F1": 1, "Stair_F2a": 2, "Landing": 2, "Stair_F2b": 2}   # a flight stays whole in the storey it climbs in
STAIR_BUILD = {"Plinth": 1, "Slab2": 2, "Stair_F1": 2, "Slab3": 3, "Landing": 3, "Stair_F2a": 3, "Stair_F2b": 3, "Slab4_strip": 4}   # poured with the slab it lands on
pick = lambda n: [o for o in slabs if STAIR_BUILD[o.name] == n]
slab_lv = {1: lambda z: z < 1.7, 2: lambda z: 1.7 <= z < 4.7, 3: lambda z: 4.7 <= z < 7.8, 4: lambda z: z >= 7.8}

arch = [o for n in ("A_Walls", "A_Windows_Doors", "A_Louvers_Screens", "A_Railings", "A_Finishes") for o in L(n)]
# partitions get their own plaster so the viewer's wall finishes (brick, stone...) paint only the outside walls
import re
INTERIOR = {"Bath", "Bath0_S", "Bath1_S", "Part0a", "Part0b", "Part1a", "Part1b", "StairWall", "Wall_g", "Wall_store"}
plaster_int = bpy.data.materials["Plaster"].copy()
plaster_int.name = "PlasterInt"
for o in L("A_Walls"):
    if re.sub(r"[\.\d]+$", "", o.name) in INTERIOR:
        o.data.materials[0] = plaster_int
bpy.context.view_layer.update()
furn = L("A_Interior_Furniture")   # exported as house_furn1..3 so the viewer can hide it to show the floor area
arch += L("A_Roof")
lou = L("A_Louvers_Screens")   # tall frames are cut per floor (see the bisect in the .blend)
brk = L("A_Louver_Brackets")   # whole-height parts: split by face height so each floor owns its share
# items on the side walls exist only on an end (corner) unit; a middle unit has party walls there
def side_of(o):  # BalSide* (the balcony's own end rails) are deliberately not here: every unit keeps them
    n = o.name
    if n.startswith(("LW", "LouverL", "BrkL")):
        return "L"
    if n.startswith("RW"):   # the front screen (LouverFR) and its brackets belong to every unit
        return "R"
    if n.startswith("Gable"):
        return "L" if sum((o.matrix_world @ Vector(c)).x for c in o.bound_box) / 8 < 2.25 else "R"
    return None


def party_panel(name, x0, x1, z0, z1):
    """Plain wall 0.1 m thick over a side of the unit; level 4 follows the underside of the 10 deg roof."""
    ys = (-1.45, 8.15)
    zt = (lambda y: z1) if z1 else (lambda y: 11.27 - (y + 0.8) * tn - 0.1)
    v = [(x, y, z) for x in (x0, x1) for (y, z) in ((ys[0], z0), (ys[1], z0), (ys[1], zt(ys[1])), (ys[0], zt(ys[0])))]
    f = [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]
    me = bpy.data.meshes.new(name)
    me.from_pydata(v, [], f)
    me.materials.append(bpy.data.materials["Plaster"])
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


tall = lambda o: max((o.matrix_world @ Vector(c)).z for c in o.bound_box) - min((o.matrix_world @ Vector(c)).z for c in o.bound_box) > 3.3
# the floor-3 ceiling belongs to the roof layer, so hiding the roof shows the rooms of floor 3 from above
lvl = lambda o: 4 if o.name == "Ceiling_F3" else level(cz(o))
house = [merge("house_site", L("03_Site"))]
names = {1: "floor1", 2: "floor2", 3: "floor3", 4: "roof"}
for lv in (1, 2, 3, 4):
    common = [o for o in arch if lvl(o) == lv and not side_of(o) and not (tall(o) and o in lou)]
    common += [(o, lambda z, lv=lv: level(z) == lv) for o in lou if tall(o) and not side_of(o)]
    common += [(o, lambda z, lv=lv: level(z) == lv) for o in brk if not side_of(o)]
    common += [(o, slab_lv[lv]) for o in slabs if o.name not in STAIR_HOUSE]
    common += [o for o in slabs if STAIR_HOUSE.get(o.name) == lv]
    house.append(merge(f"house_{names[lv]}", common))
    if any(lvl(o) == lv for o in furn):
        house.append(merge(f"house_furn{lv}", [o for o in furn if lvl(o) == lv]))
    for s in "LR":
        sides = [o for o in arch if lvl(o) == lv and side_of(o) == s and not (tall(o) and o in lou)]
        sides += [(o, lambda z, lv=lv: level(z) == lv) for o in lou if tall(o) and side_of(o) == s]
        sides += [(o, lambda z, lv=lv: level(z) == lv) for o in brk if side_of(o) == s]
        if sides:
            house.append(merge(f"house_side{s}{lv}", sides))
    z0, z1 = (LEVEL_Z[lv - 1] if lv < 4 else (9.4, None))
    house.append(party_panel(f"house_partyL{lv}", -0.175, -0.075, z0, z1))
    house.append(party_panel(f"house_partyR{lv}", 4.575, 4.675, z0, z1))
export("house.glb", house)
cols = L("S_Columns")
s1, s2, s3, s4 = (lambda z: z < 1.7), (lambda z: 1.7 <= z < 4.7), (lambda z: 4.7 <= z < 7.8), (lambda z: z >= 7.8)
c1, c2, c3 = (lambda z: z < 3.93), (lambda z: 3.93 <= z < 6.05), (lambda z: z >= 6.05)
export("structure.glb", [
    merge("s_piles", L("S_Piles")),
    merge("s_footings", L("S_PileCaps")),
    merge("s_beams1", L("S_Beams_Ground")),
    merge("s_columns1", cols, c1), merge("s_columns2", cols, c2), merge("s_columns3", cols, c3),
    merge("s_slabs1", pick(1)), merge("s_slabs2", pick(2)), merge("s_slabs3", pick(3)), merge("s_slabs4", pick(4)),
    merge("s_beams2", L("S_Beams_Floor2")), merge("s_beams3", L("S_Beams_Floor3")), merge("s_beams4", L("S_Beams_Roof")),
    merge("s_roof", L("S_Roof_Steel")),
])
rc, rb, rs, rst = L("S_Rebar_Columns"), L("S_Rebar_Beams"), L("S_Rebar_Slabs"), L("S_Rebar_Stairs")
export("rebar.glb", [
    merge("r_footings", L("S_Rebar_Footings")),
    merge("r_beams1", rb, lambda z: z < 1.4),
    merge("r_columns1", rc, c1), merge("r_columns2", rc, c2), merge("r_columns3", rc, c3),
    merge("r_slabs1", rs, s1), merge("r_slabs2", [(o, s2) for o in rs] + [(o, lambda z: z < 3.3) for o in rst]), merge("r_slabs3", [(o, s3) for o in rs] + [(o, lambda z: z >= 3.3) for o in rst]), merge("r_slabs4", rs, s4),
    merge("r_beams2", rb, lambda z: 1.4 <= z < 4.7), merge("r_beams3", rb, lambda z: 4.7 <= z < 7.5), merge("r_beams4", rb, lambda z: z >= 7.5),
])
for f in sorted(os.listdir(OUT)):
    print("exported", f, os.path.getsize(os.path.join(OUT, f)))







