extends Node3D
# Banc d'essai des personnages, piste Godot.
#
# La scène est celle des autres pistes : la couche d'actions commune l'a planifiée, et son relevé
# (tous les volumes affichés, image par image) est rejoué ici. Godot fait trois choses lui-même :
#   - l'affichage (lumière, ombres portées, caméra) ;
#   - les bras et les jambes : seuls l'épaule et le poignet (la hanche et la cheville) sont repris
#     du relevé ; le coude et le genou sont placés par l'outil d'articulation du moteur
#     (TwoBoneIK3D), avec une règle de coude simple et sans les règles d'évitement de la piste 3D ;
#   - en mode relevé (-- --releve=... --sortie=...), il réécrit ce qu'il a réellement placé, dans
#     le même format, pour que le même outil de contrôle le lise.

const LARGEUR := 10

var tete: Dictionary
var data: PackedFloat32Array
var n := 0
var nv := 0
var fps := 30.0
var duree := 0.0
var vols: Array = []
var formes: Array = []
var membres: Array = []
var hanches := {}
var mats := {}
var t := 0.0
var vitesse := 1.0
var pause := false
var vue := "suivie"
var cible := Vector3(0, 0.5, 0)
var cam: Camera3D
var curseur: HSlider
var heure: Label
var bulle: Label
var debit: Label
var bouton_pause: Button
var outil := false
var leger := false


func _ready() -> void:
	var chemin := "res://donnees/scene-a"
	var sortie := ""
	for a in OS.get_cmdline_user_args():
		if a.begins_with("--releve="):
			chemin = a.substr(9)
		elif a.begins_with("--sortie="):
			sortie = a.substr(9)
	if OS.has_feature("web"):
		var h := str(JavaScriptBridge.eval("window.location.hash"))
		outil = h.contains("outil")
		leger = h.contains("leger")
		if h.contains("pause"):
			pause = true
		if h.contains("vue=large"):
			vue = "large"
	tete = JSON.parse_string(FileAccess.get_file_as_string(chemin + ".json"))
	data = FileAccess.get_file_as_bytes(chemin + ".bin").to_float32_array()
	vols = tete["volumes"]
	nv = vols.size()
	n = int(tete["n"])
	fps = float(tete["fps"])
	duree = float(tete["duree"])
	_decor()
	_volumes()
	if sortie != "":
		await _releve(sortie)
		get_tree().quit()
		return
	_lecteur()
	_poser(0.0)
	_cadrer(0.0)


# ─── Le décor et la lumière ──────────────────────────────────────────────────
func _mat(couleur: Color) -> StandardMaterial3D:
	var cle := couleur.to_html(false)
	if not mats.has(cle):
		var m := StandardMaterial3D.new()
		m.albedo_color = couleur
		m.roughness = 0.85
		mats[cle] = m
	return mats[cle]


func _decor() -> void:
	var env := Environment.new()
	env.background_mode = Environment.BG_COLOR
	env.background_color = Color("#F3E7D3")
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color("#FFF3E0")
	env.ambient_light_energy = 0.3
	var we := WorldEnvironment.new()
	we.environment = env
	add_child(we)
	var sun := DirectionalLight3D.new()
	sun.light_color = Color("#FFF1DC")
	sun.light_energy = 0.45
	sun.shadow_enabled = true
	sun.shadow_bias = 0.05
	sun.shadow_blur = 1.5
	sun.directional_shadow_mode = DirectionalLight3D.SHADOW_ORTHOGONAL
	sun.directional_shadow_max_distance = 22.0
	add_child(sun)
	sun.look_at_from_position(Vector3(-2.5, 6, 4.5), Vector3.ZERO)
	var p: Dictionary = tete["piece"]
	var sol := MeshInstance3D.new()
	var plan := PlaneMesh.new()
	plan.size = Vector2(float(p["x1"]) - float(p["x0"]) + 4.0, float(p["z1"]) - float(p["z0"]) + 4.0)
	sol.mesh = plan
	sol.material_override = _mat(Color("#D9B48A"))
	sol.position = Vector3((float(p["x0"]) + float(p["x1"])) / 2.0, 0, (float(p["z0"]) + float(p["z1"])) / 2.0)
	add_child(sol)
	var mur := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = Vector3(float(p["x1"]) - float(p["x0"]) + 4.0, 3.2, 0.1)
	mur.mesh = bm
	mur.material_override = _mat(Color("#EAD9BD"))
	mur.position = Vector3(sol.position.x, 1.6, float(p["z0"]) - 0.05)
	add_child(mur)
	cam = Camera3D.new()
	cam.fov = 30.0
	cam.near = 0.1
	cam.far = 60.0
	add_child(cam)
	if not leger:
		get_viewport().msaa_3d = Viewport.MSAA_2X


# ─── Les volumes ─────────────────────────────────────────────────────────────
func _v(o: int) -> Vector3:
	return Vector3(data[o], data[o + 1], data[o + 2])


func _q(o: int) -> Quaternion:
	return Quaternion(data[o], data[o + 1], data[o + 2], data[o + 3]).normalized()


func _couleur(d: Dictionary) -> Color:
	if d.get("couleur") != null:
		return Color.hex((int(d["couleur"]) << 8) | 0xFF)
	return Color("#C89B66") if d["genre"] == "meuble" else Color("#AAAAAA")


func _boudin(r: float, l: float, couleur: Color) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	var c := CapsuleMesh.new()
	c.radius = r
	c.height = l + 2.0 * r
	c.radial_segments = 16
	c.rings = 5
	mi.mesh = c
	mi.material_override = _mat(couleur)
	return mi


func _volumes() -> void:
	var paires := {}
	for i in nv:
		var d: Dictionary = vols[i]
		var o := i * LARGEUR
		var mi: MeshInstance3D = null
		if d["genre"] == "membre":
			paires[str(d["qui"]) + "." + str(d["partie"])] = i
		elif d["k"] == "e":
			mi = MeshInstance3D.new()
			var s := SphereMesh.new()
			s.radius = 1.0
			s.height = 2.0
			s.radial_segments = 24
			s.rings = 12
			mi.mesh = s
			mi.material_override = _mat(_couleur(d))
		elif d["k"] == "c":
			mi = _boudin(data[o + 6], _v(o).distance_to(_v(o + 3)), _couleur(d))
		elif d["k"] == "b":
			mi = MeshInstance3D.new()
			var b := BoxMesh.new()
			b.size = Vector3(data[o + 7], data[o + 8], data[o + 9]) * 2.0
			mi.mesh = b
			mi.material_override = _mat(_couleur(d))
		else:
			mi = MeshInstance3D.new()
			var y := CylinderMesh.new()
			y.top_radius = data[o + 3]
			y.bottom_radius = data[o + 3]
			y.height = data[o + 4] * 2.0
			mi.mesh = y
			mi.material_override = _mat(_couleur(d))
			mi.position = _v(o)
		if mi:
			add_child(mi)
		formes.append(mi)
		if d["partie"] == "hips" and not hanches.has(d["qui"]):
			hanches[d["qui"]] = i
	for qui in tete["acteurs"].keys():
		for cote in ["L", "R"]:
			var autre: String = "R" if cote == "L" else "L"
			_membre(qui, paires["%s.upperArm%s" % [qui, cote]], paires["%s.foreArm%s" % [qui, cote]], true, paires["%s.upperArm%s" % [qui, autre]])
			_membre(qui, paires["%s.thigh%s" % [qui, cote]], paires["%s.shin%s" % [qui, cote]], false, paires["%s.thigh%s" % [qui, autre]])


func _membre(qui: String, haut: int, bas: int, bras: bool, en_face: int) -> void:
	var oh := haut * LARGEUR
	var ob := bas * LARGEUR
	var l1 := _v(oh).distance_to(_v(oh + 3))
	var l2 := _v(ob).distance_to(_v(ob + 3))
	var sk := Skeleton3D.new()
	sk.add_bone("haut")
	sk.add_bone("bas")
	sk.add_bone("bout")
	sk.set_bone_parent(1, 0)
	sk.set_bone_parent(2, 1)
	sk.set_bone_rest(0, Transform3D())
	sk.set_bone_rest(1, Transform3D(Basis(), Vector3(0, l1, 0)))
	sk.set_bone_rest(2, Transform3D(Basis(), Vector3(0, l2, 0)))
	sk.reset_bone_poses()
	add_child(sk)
	var vers := Node3D.new()
	var pole := Node3D.new()
	add_child(vers)
	add_child(pole)
	var ik := TwoBoneIK3D.new()
	sk.add_child(ik)
	ik.setting_count = 1
	ik.set_root_bone_name(0, "haut")
	ik.set_middle_bone_name(0, "bas")
	ik.set_end_bone_name(0, "bout")
	ik.set_target_node(0, ik.get_path_to(vers))
	ik.set_pole_node(0, ik.get_path_to(pole))
	var attaches: Array = []
	for k in 2:
		var att := BoneAttachment3D.new()
		sk.add_child(att)
		att.bone_name = "haut" if k == 0 else "bas"
		var l := l1 if k == 0 else l2
		var mi := _boudin(data[(oh if k == 0 else ob) + 6], l, _couleur(vols[haut if k == 0 else bas]))
		mi.position = Vector3(0, l / 2.0, 0)
		att.add_child(mi)
		attaches.append(att)
	membres.append({"qui": qui, "haut": haut, "bas": bas, "bras": bras, "en_face": en_face, "sk": sk, "vers": vers, "pole": pole, "bas_att": attaches[1], "l2": l2})


# ─── Une image ───────────────────────────────────────────────────────────────
func _poser(tt: float) -> void:
	var f := clampf(tt * fps, 0.0, float(n - 1))
	var i0 := int(floor(f))
	var i1 := mini(i0 + 1, n - 1)
	var k := f - float(i0)
	var b0 := i0 * nv * LARGEUR
	var b1 := i1 * nv * LARGEUR
	for i in nv:
		var mi: MeshInstance3D = formes[i]
		if mi == null:
			continue
		var d: Dictionary = vols[i]
		if d["genre"] == "meuble":
			if d["k"] == "b":
				mi.transform = Transform3D(Basis(_q(i * LARGEUR + 3)), _v(i * LARGEUR))
			continue
		var o0 := b0 + i * LARGEUR
		var o1 := b1 + i * LARGEUR
		if d["k"] == "c":
			var a := _v(o0).lerp(_v(o1), k)
			var b := _v(o0 + 3).lerp(_v(o1 + 3), k)
			var axe := b - a
			var base := Basis()
			if axe.length() > 1e-5:
				base = Basis(Quaternion(Vector3.UP, axe.normalized()))
			mi.transform = Transform3D(base, (a + b) / 2.0)
		else:
			var q := _q(o0 + 3).slerp(_q(o1 + 3), k)
			var base2 := Basis(q)
			if d["k"] == "e":
				base2 = base2 * Basis.from_scale(Vector3(data[o0 + 7], data[o0 + 8], data[o0 + 9]).lerp(Vector3(data[o1 + 7], data[o1 + 8], data[o1 + 9]), k))
			mi.transform = Transform3D(base2, _v(o0).lerp(_v(o1), k))
	for m in membres:
		var oh0: int = b0 + int(m["haut"]) * LARGEUR
		var oh1: int = b1 + int(m["haut"]) * LARGEUR
		var ob0: int = b0 + int(m["bas"]) * LARGEUR
		var ob1: int = b1 + int(m["bas"]) * LARGEUR
		var oe0: int = b0 + int(m["en_face"]) * LARGEUR
		var racine := _v(oh0).lerp(_v(oh1), k)
		var bout := _v(ob0 + 3).lerp(_v(ob1 + 3), k)
		var hi: int = hanches[m["qui"]]
		var devant := _q(b0 + hi * LARGEUR + 3) * Vector3(0, 0, 1)
		devant.y = 0.0
		devant = devant.normalized()
		var dehors := racine - _v(oe0)
		dehors.y = 0.0
		dehors = dehors.normalized()
		var sk: Skeleton3D = m["sk"]
		sk.global_position = racine
		(m["vers"] as Node3D).global_position = bout
		# La règle de coude de cette piste : le coude part vers l'extérieur, un peu en arrière et
		# vers le bas ; le genou part vers l'avant.
		if m["bras"]:
			(m["pole"] as Node3D).global_position = racine + dehors * 0.35 - devant * 0.3 - Vector3(0, 0.3, 0)
		else:
			(m["pole"] as Node3D).global_position = racine + devant * 0.6 + dehors * 0.05 - Vector3(0, 0.1, 0)


# Le moteur ne garde le résultat de son outil d'articulation que le temps de l'image : on le relit
# là où il l'a posé, sur le nœud attaché à l'os.
func _coude(m: Dictionary, os: int) -> Vector3:
	var att: Node3D = m["bas_att"]
	return att.global_position if os == 1 else att.global_transform * Vector3(0, float(m["l2"]), 0)


# ─── Le relevé de ce que Godot a réellement placé ────────────────────────────
func _releve(dossier: String) -> void:
	# L'outil d'articulation travaille une fois par image du moteur : on pose, on laisse passer
	# une image, on relit.
	var out := data.duplicate()
	await get_tree().process_frame
	for i in n:
		_poser(float(i) / fps)
		await get_tree().process_frame
		var base := i * nv * LARGEUR
		for m in membres:
			var c := _coude(m, 1)
			var e := _coude(m, 2)
			var oh: int = base + int(m["haut"]) * LARGEUR
			var ob: int = base + int(m["bas"]) * LARGEUR
			var s := (m["sk"] as Skeleton3D).global_position
			out[oh] = s.x
			out[oh + 1] = s.y
			out[oh + 2] = s.z
			out[oh + 3] = c.x
			out[oh + 4] = c.y
			out[oh + 5] = c.z
			out[ob] = c.x
			out[ob + 1] = c.y
			out[ob + 2] = c.z
			out[ob + 3] = e.x
			out[ob + 4] = e.y
			out[ob + 5] = e.z
	var f := FileAccess.open(dossier + "/releve.bin", FileAccess.WRITE)
	f.store_buffer(out.to_byte_array())
	f.close()
	print("%d images relevées" % n)


# ─── La caméra (les mêmes vues que les autres pistes) ────────────────────────
func _cadrer(dt: float) -> void:
	var p: Dictionary = tete["piece"]
	var large := vue == "large"
	var foyer := Vector3((float(p["x0"]) + float(p["x1"])) / 2.0, 0.45, 0.1)
	if not large:
		var somme := Vector3.ZERO
		var combien := 0
		var actifs: Array = []
		for e in tete["evenements"]:
			if float(e["t0"]) - 0.4 <= t and t <= float(e["t1"]) + 0.6:
				actifs.append(str(e["texte"]))
		var i0 := mini(int(t * fps), n - 1)
		for qui in tete["acteurs"].keys():
			var nom := str(tete["acteurs"][qui])
			var actif := false
			for texte in actifs:
				if texte.contains(nom):
					actif = true
			if actifs.size() > 0 and not actif:
				continue
			somme += _v((i0 * nv + int(hanches[qui])) * LARGEUR)
			combien += 1
		foyer = somme / float(combien) if combien > 0 else Vector3(0, 0.5, 0)
		foyer.y = 0.5
	var k := 1.0 if dt <= 0.0 or dt > 0.2 else 1.0 - exp(-dt * 2.2)
	cible = cible.lerp(foyer, k)
	var taille := get_viewport().get_visible_rect().size
	var etroit := taille.x / maxf(1.0, taille.y)
	var dist := maxf(7.4, 9.6 / maxf(0.9, etroit) + 2.2) if large else 4.3
	cam.position = cible + Vector3(0.0 if large else 0.5, 2.1 if large else 1.05, dist)
	cam.look_at(cible + Vector3(0, 0.0 if large else 0.12, 0))


# ─── Le lecteur ──────────────────────────────────────────────────────────────
func _bouton(texte: String, parent: Node, f: Callable) -> Button:
	var b := Button.new()
	b.text = texte
	b.pressed.connect(f)
	b.focus_mode = Control.FOCUS_NONE
	parent.add_child(b)
	return b


func _lecteur() -> void:
	var couche := CanvasLayer.new()
	add_child(couche)
	bulle = Label.new()
	bulle.position = Vector2(14, 10)
	bulle.add_theme_color_override("font_color", Color("#3A2A1A"))
	bulle.add_theme_font_size_override("font_size", 18)
	couche.add_child(bulle)
	var barre := HBoxContainer.new()
	barre.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_WIDE)
	barre.offset_top = -46
	barre.offset_left = 10
	barre.offset_right = -10
	barre.offset_bottom = -8
	barre.add_theme_constant_override("separation", 8)
	couche.add_child(barre)
	bouton_pause = _bouton("Pause", barre, func(): pause = not pause)
	curseur = HSlider.new()
	curseur.min_value = 0.0
	curseur.max_value = duree
	curseur.step = 0.01
	curseur.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	curseur.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	curseur.focus_mode = Control.FOCUS_NONE
	curseur.value_changed.connect(func(v: float): if absf(v - t) > 0.02: t = v)
	barre.add_child(curseur)
	heure = Label.new()
	heure.add_theme_color_override("font_color", Color("#3A2A1A"))
	barre.add_child(heure)
	_bouton("¼", barre, func(): vitesse = 0.25)
	_bouton("½", barre, func(): vitesse = 0.5)
	_bouton("1×", barre, func(): vitesse = 1.0)
	_bouton("Suivie", barre, func(): vue = "suivie")
	_bouton("Large", barre, func(): vue = "large")
	debit = Label.new()
	debit.add_theme_color_override("font_color", Color("#3A2A1A"))
	barre.add_child(debit)


func _process(dt: float) -> void:
	if cam == null or curseur == null:
		return
	if outil:
		# Pour les captures : la page dit quel instant et quelle vue montrer.
		var v := str(JavaScriptBridge.eval("window.__voir || ''"))
		if v != "":
			var morceaux := v.split(",")
			t = float(morceaux[0])
			vue = morceaux[1]
			pause = true
			_poser(t)
			_cadrer(0.0)
			JavaScriptBridge.eval("window.__vu = '%s'" % v)
			return
	if not pause:
		t += dt * vitesse
		if t > duree:
			t = 0.0
	_poser(t)
	_cadrer(dt)
	curseur.set_value_no_signal(t)
	heure.text = "%.1f s / %.1f s" % [t, duree]
	bouton_pause.text = "Lecture" if pause else "Pause"
	debit.text = "%d img/s" % int(Engine.get_frames_per_second())
	var texte := ""
	for e in tete["evenements"]:
		if float(e["t0"]) <= t and t <= float(e["t1"]):
			texte = str(e["texte"])
	bulle.text = texte
