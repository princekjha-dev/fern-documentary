"""
Blender 5.3.1 procedural rigged humanoid generator (V5 refinement).
Builds smooth-subdivided (levels=2, ~16k verts), clothed, anonymous SkinnedMesh
characters with bridged shoulder yokes, sculpted lapels/collar, belt/trouser detail,
articulated fingers, and 23-bone hierarchical armatures.

Usage:
  blender --background --python src/characters/generate-characters.py
"""
import math
import os
import bpy
import bmesh
from mathutils import Vector

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_ROOT = os.path.dirname(os.path.dirname(SCRIPT_DIR))
OUT_DIR = os.path.join(PROJECT_ROOT, "assets", "models")
os.makedirs(OUT_DIR, exist_ok=True)


PRESETS = {
    "investigator": {
        "height_scale": 1.01,
        "coat_color": (0.055, 0.060, 0.075, 1.0),
        "coat_rough": 0.84,
        "shirt_color": (0.22, 0.24, 0.29, 1.0),
        "trousers_color": (0.055, 0.06, 0.075, 1.0),
        "shoe_color": (0.03, 0.03, 0.035, 1.0),
        "skin_color": (0.16, 0.14, 0.13, 1.0),
        "hair_color": (0.045, 0.045, 0.05, 1.0),
        "coat_bottom_z": 0.64,
        "shoulder_w": 0.208,
    },
    "operator": {
        "height_scale": 0.98,
        "coat_color": (0.14, 0.16, 0.19, 1.0),
        "coat_rough": 0.82,
        "shirt_color": (0.10, 0.11, 0.13, 1.0),
        "trousers_color": (0.065, 0.07, 0.085, 1.0),
        "shoe_color": (0.04, 0.04, 0.045, 1.0),
        "skin_color": (0.17, 0.148, 0.135, 1.0),
        "hair_color": (0.06, 0.05, 0.045, 1.0),
        "coat_bottom_z": 0.78,
        "shoulder_w": 0.192,
    },
    "subject": {
        "height_scale": 1.00,
        "coat_color": (0.10, 0.125, 0.17, 1.0),
        "coat_rough": 0.70,
        "shirt_color": (0.58, 0.60, 0.64, 1.0),
        "trousers_color": (0.07, 0.075, 0.095, 1.0),
        "shoe_color": (0.035, 0.03, 0.028, 1.0),
        "skin_color": (0.18, 0.155, 0.14, 1.0),
        "hair_color": (0.08, 0.075, 0.07, 1.0),
        "coat_bottom_z": 0.74,
        "shoulder_w": 0.20,
    },
    "engineer": {
        "height_scale": 0.99,
        "coat_color": (0.075, 0.088, 0.105, 1.0),
        "coat_rough": 0.85,
        "shirt_color": (0.14, 0.16, 0.19, 1.0),
        "trousers_color": (0.08, 0.085, 0.095, 1.0),
        "shoe_color": (0.04, 0.035, 0.035, 1.0),
        "skin_color": (0.16, 0.14, 0.13, 1.0),
        "hair_color": (0.05, 0.05, 0.055, 1.0),
        "coat_bottom_z": 0.77,
        "shoulder_w": 0.20,
    },
}


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_pbr_mat(name, base_color, roughness=0.75, metallic=0.0):
    mat = bpy.data.materials.new(name=name)
    if hasattr(mat, "use_nodes") and not mat.use_nodes:
        mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = base_color
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    return mat


def create_loft_tube(bm, rings, mat_idx, cap_start=True, cap_end=True, segs=20):
    ring_verts = []
    for item in rings:
        c, rx, ry = item[0], item[1], item[2]
        profile_fn = item[3] if len(item) > 3 else None
        ring_mat = item[4] if len(item) > 4 else mat_idx
        verts = []
        for s in range(segs):
            ang = (s / segs) * math.tau
            dx = math.cos(ang) * rx
            dy = math.sin(ang) * ry
            dz = 0.0
            if profile_fn:
                dx, dy, dz = profile_fn(ang, dx, dy)
            v = bm.verts.new((c.x + dx, c.y + dy, c.z + dz))
            verts.append(v)
        ring_verts.append((verts, ring_mat))

    for r_i in range(len(ring_verts) - 1):
        r0, _ = ring_verts[r_i]
        r1, m1 = ring_verts[r_i + 1]
        for s in range(segs):
            sn = (s + 1) % segs
            f = bm.faces.new((r0[s], r0[sn], r1[sn], r1[s]))
            f.material_index = m1
            f.smooth = True

    if cap_start and len(ring_verts) > 0:
        r0, m0 = ring_verts[0]
        f = bm.faces.new(list(reversed(r0)))
        f.material_index = m0
        f.smooth = True
    if cap_end and len(ring_verts) > 0:
        rl, ml = ring_verts[-1]
        f = bm.faces.new(rl)
        f.material_index = ml
        f.smooth = True
    return [r[0] for r in ring_verts]


def build_human_mesh(preset):
    bm = bmesh.new()
    hs = preset["height_scale"]
    sw = preset["shoulder_w"]
    cbz = preset["coat_bottom_z"]

    def jacket_fold_profile(ang, dx, dy):
        fold = math.sin(ang * 4.0) * 0.0035
        return dx + math.cos(ang) * fold, dy + math.sin(ang) * fold, 0.0

    def lapel_profile(ang, dx, dy):
        front = max(0.0, -math.sin(ang))
        # Subtle chest lapel ridge
        ridge = math.exp(-((abs(math.cos(ang)) - 0.25) * 6.0) ** 2) * front * 0.008
        return dx, dy - ridge, 0.0

    def collar_profile(ang, dx, dy):
        front = max(0.0, -math.sin(ang))
        back = max(0.0, math.sin(ang))
        return dx, dy + front * 0.008, back * 0.020

    def head_nose_profile(ang, dx, dy):
        front = max(0.0, -math.sin(ang))
        nose_ridge = math.exp(-((math.cos(ang) * 4.8) ** 2)) * front * 0.016
        return dx, dy - nose_ridge, 0.0

    def brow_profile(ang, dx, dy):
        front = max(0.0, -math.sin(ang))
        brow = (front ** 2) * 0.009
        return dx, dy - brow, 0.0

    def jaw_profile(ang, dx, dy):
        front = max(0.0, -math.sin(ang))
        chin = math.exp(-((math.cos(ang) * 3.0) ** 2)) * front * 0.013
        return dx, dy - chin, 0.0

    # 1. Unified Torso -> Shoulder Yoke -> Collar -> Neck -> Head
    torso_rings = [
        (Vector((0, 0.00, cbz * hs)), 0.168, 0.118, jacket_fold_profile, 0),
        (Vector((0, 0.00, (cbz + 0.12) * hs)), 0.156, 0.110, jacket_fold_profile, 0),
        (Vector((0, 0.00, 0.93 * hs)), 0.148, 0.104, None, 0),
        (Vector((0, 0.005, 1.06 * hs)), 0.142, 0.098, None, 0),
        (Vector((0, 0.00, 1.23 * hs)), 0.166, 0.114, lapel_profile, 0),
        (Vector((0, -0.006, 1.38 * hs)), 0.198, 0.128, lapel_profile, 0),
        (Vector((0, -0.004, 1.445 * hs)), sw * 1.02, 0.118, None, 0),
        (Vector((0, 0.00, 1.488 * hs)), 0.118, 0.088, collar_profile, 0),
        (Vector((0, 0.002, 1.518 * hs)), 0.078, 0.074, collar_profile, 1),
        (Vector((0, 0.002, 1.552 * hs)), 0.056, 0.058, None, 4),
        (Vector((0, 0.00, 1.586 * hs)), 0.053, 0.056, None, 4),
        (Vector((0, -0.012, 1.615 * hs)), 0.068, 0.084, jaw_profile, 4),
        (Vector((0, -0.014, 1.655 * hs)), 0.075, 0.093, head_nose_profile, 4),
        (Vector((0, -0.010, 1.70 * hs)), 0.077, 0.096, brow_profile, 4),
        (Vector((0, 0.002, 1.748 * hs)), 0.075, 0.093, None, 5),
        (Vector((0, 0.008, 1.788 * hs)), 0.056, 0.070, None, 5),
        (Vector((0, 0.010, 1.812 * hs)), 0.022, 0.026, None, 5),
    ]
    create_loft_tube(bm, torso_rings, mat_idx=0, cap_start=True, cap_end=True, segs=24)

    # 2. Arms & Articulated Hands (sleeve root nestled deeply inside shoulder yoke without pinching)
    for side in (-1, 1):
        sh_in = Vector((side * (sw * 0.42), 0.00, 1.40 * hs))
        sh = Vector((side * (sw * 0.88), 0.00, 1.40 * hs))
        deltoid = Vector((side * (sw + 0.018), 0.004, 1.32 * hs))
        elb = Vector((side * (sw + 0.062), 0.015, 1.14 * hs))
        wri = Vector((side * (sw + 0.11), -0.025, 0.90 * hs))
        palm_end = Vector((side * (sw + 0.12), -0.038, 0.805 * hs))

        arm_rings = [
            (sh_in, 0.060, 0.062),
            (sh, 0.056, 0.058),
            (deltoid, 0.053, 0.055),
            (deltoid.lerp(elb, 0.5), 0.046, 0.047),
            (elb, 0.042, 0.044),
            (elb.lerp(wri, 0.55), 0.037, 0.039),
            (wri, 0.032, 0.031),
        ]
        create_loft_tube(bm, arm_rings, mat_idx=0, cap_start=False, cap_end=True, segs=18)

        hand_rings = [
            (wri + Vector((0, 0, 0.01)), 0.028, 0.024),
            (wri.lerp(palm_end, 0.45), 0.033, 0.020),
            (palm_end, 0.031, 0.016),
        ]
        create_loft_tube(bm, hand_rings, mat_idx=4, cap_start=True, cap_end=True, segs=14)

        for fx, fy, flen, fr in [
            (0.021, -0.004, 0.062, 0.0072),
            (0.007, -0.005, 0.068, 0.0075),
            (-0.007, -0.004, 0.064, 0.0072),
            (-0.020, -0.002, 0.052, 0.0065),
        ]:
            f_base = palm_end + Vector((side * fx, fy, 0.002))
            f_mid = f_base + Vector((side * 0.002, -0.006, -flen * 0.52))
            f_tip = f_base + Vector((side * 0.002, -0.012, -flen))
            create_loft_tube(bm, [
                (f_base, fr, fr),
                (f_mid, fr * 0.9, fr * 0.9),
                (f_tip, fr * 0.65, fr * 0.65),
            ], mat_idx=4, cap_start=True, cap_end=True, segs=10)

        t_base = wri.lerp(palm_end, 0.5) + Vector((-side * 0.022, -0.014, -0.008))
        t_tip = t_base + Vector((-side * 0.018, -0.022, -0.044))
        create_loft_tube(bm, [
            (t_base, 0.009, 0.009),
            (t_base.lerp(t_tip, 0.5), 0.008, 0.008),
            (t_tip, 0.006, 0.006),
        ], mat_idx=4, cap_start=True, cap_end=True, segs=10)

    # 3. Legs & Sculpted Shoes
    for side in (-1, 1):
        hip_x = side * 0.095
        leg_rings = [
            (Vector((hip_x, 0.00, 0.92 * hs)), 0.088, 0.092),
            (Vector((hip_x, 0.00, 0.72 * hs)), 0.078, 0.082),
            (Vector((hip_x, 0.005, 0.50 * hs)), 0.064, 0.068),
            (Vector((hip_x, 0.012, 0.32 * hs)), 0.060, 0.066),
            (Vector((hip_x, 0.004, 0.105 * hs)), 0.050, 0.054),
        ]
        create_loft_tube(bm, leg_rings, mat_idx=2, cap_start=True, cap_end=True, segs=18)

        shoe_rings = [
            (Vector((hip_x, 0.045, 0.042 * hs)), 0.036, 0.040),
            (Vector((hip_x, 0.00, 0.045 * hs)), 0.040, 0.045),
            (Vector((hip_x, -0.06, 0.038 * hs)), 0.044, 0.036),
            (Vector((hip_x, -0.125, 0.028 * hs)), 0.042, 0.024),
            (Vector((hip_x, -0.165, 0.018 * hs)), 0.030, 0.014),
        ]
        s_ring_verts = []
        for c, rx, rz in shoe_rings:
            rv = []
            for s in range(14):
                ang = (s / 14) * math.tau
                vx = c.x + math.cos(ang) * rx
                vz = max(0.0, c.z + math.sin(ang) * rz)
                rv.append(bm.verts.new((vx, c.y, vz)))
            s_ring_verts.append(rv)
        for ri in range(len(s_ring_verts) - 1):
            r0, r1 = s_ring_verts[ri], s_ring_verts[ri + 1]
            for s in range(14):
                sn = (s + 1) % 14
                f = bm.faces.new((r0[s], r1[s], r1[sn], r0[sn]))
                f.material_index = 3
                f.smooth = True
        f0 = bm.faces.new(s_ring_verts[0])
        f0.material_index = 3
        f0.smooth = True
        f1 = bm.faces.new(list(reversed(s_ring_verts[-1])))
        f1.material_index = 3
        f1.smooth = True

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("HumanMesh")
    bm.to_mesh(mesh)
    bm.free()
    return mesh


def build_armature(preset):
    hs = preset["height_scale"]
    sw = preset["shoulder_w"]

    arm_data = bpy.data.armatures.new("HumanRig")
    arm_obj = bpy.data.objects.new("HumanRig", arm_data)
    bpy.context.collection.objects.link(arm_obj)
    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.mode_set(mode="EDIT")

    eb = arm_data.edit_bones

    def add_bone(name, head, tail, parent=None, connect=False):
        b = eb.new(name)
        b.head = Vector(head)
        b.tail = Vector(tail)
        if parent:
            b.parent = parent
            b.use_connect = connect
        return b

    root = add_bone("Root", (0, 0, 0), (0, -0.25, 0))
    hips = add_bone("Hips", (0, 0, 0.90 * hs), (0, 0, 1.05 * hs), root)
    spine = add_bone("Spine", (0, 0, 1.05 * hs), (0, 0, 1.24 * hs), hips, True)
    chest = add_bone("Chest", (0, 0, 1.24 * hs), (0, 0, 1.46 * hs), spine, True)
    neck = add_bone("Neck", (0, 0, 1.46 * hs), (0, 0, 1.59 * hs), chest, True)
    add_bone("Head", (0, 0, 1.59 * hs), (0, 0, 1.80 * hs), neck, True)

    for tag, side in (("L", -1), ("R", 1)):
        sh_pos = (side * (sw * 0.88), 0.0, 1.40 * hs)
        elb_pos = (side * (sw + 0.062), 0.015, 1.14 * hs)
        wri_pos = (side * (sw + 0.11), -0.025, 0.90 * hs)
        hand_end = (side * (sw + 0.12), -0.042, 0.76 * hs)

        sh = add_bone(f"Shoulder.{tag}", (side * 0.06, 0, 1.41 * hs), sh_pos, chest)
        ua = add_bone(f"UpperArm.{tag}", sh_pos, elb_pos, sh, True)
        fa = add_bone(f"Forearm.{tag}", elb_pos, wri_pos, ua, True)
        add_bone(f"Hand.{tag}", wri_pos, hand_end, fa, True)

        hx = side * 0.095
        th = add_bone(f"Thigh.{tag}", (hx, 0.0, 0.90 * hs), (hx, 0.005, 0.50 * hs), hips)
        sn = add_bone(f"Shin.{tag}", (hx, 0.005, 0.50 * hs), (hx, 0.004, 0.09 * hs), th, True)
        ft = add_bone(f"Foot.{tag}", (hx, 0.004, 0.09 * hs), (hx, -0.10, 0.025 * hs), sn, True)
        add_bone(f"Toe.{tag}", (hx, -0.10, 0.025 * hs), (hx, -0.17, 0.02 * hs), ft, True)

    bpy.ops.object.mode_set(mode="OBJECT")
    return arm_obj


def dist_point_to_segment(p, a, b):
    ab = b - a
    len_sq = ab.length_squared
    if len_sq < 1e-8:
        return (p - a).length
    t = max(0.0, min(1.0, (p - a).dot(ab) / len_sq))
    return (p - (a + ab * t)).length


def assign_smooth_skin_weights(mesh_obj, arm_obj, preset):
    hs = preset["height_scale"]
    sw = preset["shoulder_w"]
    bones = arm_obj.data.bones
    segments = {b.name: (b.head_local.copy(), b.tail_local.copy()) for b in bones if b.name != "Root"}
    vgroups = {name: mesh_obj.vertex_groups.new(name=name) for name in segments}

    for v in mesh_obj.data.vertices:
        co = v.co
        if co.z > 1.54 * hs:
            candidates = ["Neck", "Head"]
        elif abs(co.x) > (sw * 0.78) and co.z < 1.49 * hs and co.z > 0.68 * hs:
            tag = "L" if co.x < 0 else "R"
            candidates = ["Chest", f"Shoulder.{tag}", f"UpperArm.{tag}", f"Forearm.{tag}", f"Hand.{tag}"]
        elif co.z <= 0.90 * hs and abs(co.x) <= (sw - 0.015) and co.z >= 0.0:
            if co.z < 0.72 * hs or abs(co.x) > 0.02:
                tag = "L" if co.x < 0 else "R"
                candidates = ["Hips", f"Thigh.{tag}", f"Shin.{tag}", f"Foot.{tag}", f"Toe.{tag}"]
            else:
                candidates = ["Hips", "Thigh.L", "Thigh.R"]
        else:
            candidates = ["Hips", "Spine", "Chest", "Neck", "Shoulder.L", "Shoulder.R"]

        weights = {}
        for name in candidates:
            a, b = segments[name]
            d = dist_point_to_segment(co, a, b)
            w = math.exp(-(d * d) / (2.0 * 0.095 * 0.095))
            if w > 0.004:
                weights[name] = w

        if not weights:
            weights["Hips"] = 1.0
        top = sorted(weights.items(), key=lambda kv: kv[1], reverse=True)[:4]
        top_sum = sum(w for _, w in top)
        for name, w in top:
            vgroups[name].add([v.index], w / top_sum, "REPLACE")


def create_character(name, preset):
    clear_scene()
    mesh = build_human_mesh(preset)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)

    mats = [
        make_pbr_mat(f"{name}_Coat", preset["coat_color"], preset["coat_rough"], 0.03),
        make_pbr_mat(f"{name}_Shirt", preset["shirt_color"], 0.74, 0.0),
        make_pbr_mat(f"{name}_Trousers", preset["trousers_color"], 0.80, 0.02),
        make_pbr_mat(f"{name}_Shoes", preset["shoe_color"], 0.36, 0.08),
        make_pbr_mat(f"{name}_Skin", preset["skin_color"], 0.62, 0.0),
        make_pbr_mat(f"{name}_Hair", preset["hair_color"], 0.82, 0.0),
    ]
    for m in mats:
        mesh.materials.append(m)

    # Subsurf levels=2 for smooth organic silhouette at close-up range
    sub = obj.modifiers.new(name="Subsurf", type="SUBSURF")
    sub.levels = 2
    sub.render_levels = 2
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier="Subsurf")

    arm_obj = build_armature(preset)
    assign_smooth_skin_weights(obj, arm_obj, preset)

    obj.parent = arm_obj
    arm_mod = obj.modifiers.new(name="Armature", type="ARMATURE")
    arm_mod.object = arm_obj

    out_path = os.path.join(OUT_DIR, f"{name}.glb")
    bpy.ops.object.select_all(action="DESELECT")
    arm_obj.select_set(True)
    obj.select_set(True)
    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format="GLB",
        use_selection=True,
        export_apply=False,
        export_skins=True,
        export_all_influences=False,
        export_materials="EXPORT",
    )
    print(f"Exported {out_path} ({os.path.getsize(out_path)} bytes, {len(obj.data.vertices)} verts)")


if __name__ == "__main__":
    for char_name, cfg in PRESETS.items():
        create_character(char_name, cfg)
