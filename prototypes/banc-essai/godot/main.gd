extends Node3D

func _ready() -> void:
	var cam := Camera3D.new()
	cam.position = Vector3(0, 1.6, 5)
	cam.look_at_from_position(cam.position, Vector3(0, 0.5, 0))
	add_child(cam)
	var sun := DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(-50, 30, 0)
	sun.shadow_enabled = true
	add_child(sun)
	var floor_mesh := MeshInstance3D.new()
	var plane := PlaneMesh.new()
	plane.size = Vector2(6.4, 4.8)
	floor_mesh.mesh = plane
	add_child(floor_mesh)
	var body := MeshInstance3D.new()
	body.mesh = CapsuleMesh.new()
	body.position = Vector3(0, 1, 0)
	add_child(body)
