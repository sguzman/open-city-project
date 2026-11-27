//! Isolated T01/T02 feasibility fixture, not production game code.
use bevy::{app::AppExit, prelude::*};

#[derive(Resource, Default)]
struct SmokeTicks(u32);

#[derive(Resource)]
struct AutoExit(bool);

fn main() {
    #[cfg(not(target_arch = "wasm32"))]
    let auto_exit = std::env::args().any(|arg| arg == "--smoke-exit");
    #[cfg(target_arch = "wasm32")]
    let auto_exit = false;
    App::new()
        .add_plugins(DefaultPlugins)
        .insert_resource(AutoExit(auto_exit))
        .init_resource::<SmokeTicks>()
        .insert_resource(Time::<Fixed>::from_hz(60.0))
        .add_systems(Startup, setup)
        .add_systems(FixedUpdate, count_ticks)
        .add_systems(Update, finish_smoke)
        .run();
}

fn setup(
    mut commands: Commands,
    mut meshes: ResMut<Assets<Mesh>>,
    mut materials: ResMut<Assets<StandardMaterial>>,
) {
    commands.spawn((
        Camera3d::default(),
        Transform::from_xyz(-2.5, 4.5, 9.0).looking_at(Vec3::ZERO, Vec3::Y),
    ));
    commands.spawn((
        Mesh3d(meshes.add(Cuboid::new(1.0, 1.0, 1.0))),
        MeshMaterial3d(materials.add(Color::srgb(0.30, 0.55, 0.85))),
        Transform::from_xyz(0.0, 0.5, 0.0),
    ));
    commands.spawn((
        Mesh3d(meshes.add(Plane3d::default().mesh().size(8.0, 8.0))),
        MeshMaterial3d(materials.add(Color::srgb(0.65, 0.65, 0.65))),
    ));
    commands.spawn((PointLight::default(), Transform::from_xyz(4.0, 8.0, 4.0)));
    info!("OCP_SMOKE_SCENE_CREATED");
}

fn count_ticks(mut ticks: ResMut<SmokeTicks>) {
    if ticks.0 < 120 {
        ticks.0 += 1;
        if ticks.0 == 120 {
            info!("OCP_SMOKE_FIXED_TICKS=120");
        }
    }
}

fn finish_smoke(
    ticks: Res<SmokeTicks>,
    auto_exit: Res<AutoExit>,
    mut exit: MessageWriter<AppExit>,
) {
    if auto_exit.0 && ticks.0 == 120 {
        info!("OCP_SMOKE_CONTROLLED_EXIT");
        exit.write(AppExit::Success);
    }
}
