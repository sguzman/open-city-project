//! Isolated T01/T02/T06 feasibility fixture, not production game code.
use bevy::{app::AppExit, core_pipeline::tonemapping::Tonemapping, prelude::*};
mod reload;
mod lab;
mod inspection;
mod interfaces;
mod collision;
mod convex_collision;
mod human;
mod measurement;
mod lua_fixture;

#[derive(Resource, Default)]
struct SmokeTicks(u32);

#[derive(Resource)]
struct AutoExit(bool);

#[derive(Resource, Default)]
struct ImportVerified(bool);

fn main() {
    #[cfg(not(target_arch = "wasm32"))]
    let auto_exit = std::env::args().any(|arg| arg == "--smoke-exit");
    #[cfg(target_arch = "wasm32")]
    let auto_exit = false;
    #[cfg(target_arch = "wasm32")]
    let plugins = DefaultPlugins.set(WindowPlugin {
        primary_window: Some(Window {
            canvas: Some("#lab-canvas".into()),
            fit_canvas_to_parent: true,
            ..default()
        }),
        ..default()
    });
    #[cfg(not(target_arch = "wasm32"))]
    let plugins = DefaultPlugins;
    App::new()
        .add_plugins(plugins)
        .insert_resource(AutoExit(auto_exit))
        .init_resource::<SmokeTicks>()
        .init_resource::<lua_fixture::LuaState>()
        .init_resource::<ImportVerified>()
        .init_resource::<reload::ReloadState>()
        .init_resource::<lab::LabState>()
        .init_resource::<interfaces::InterfaceState>()
        .init_resource::<interfaces::OverlayState>()
        .init_asset::<interfaces::InterfaceData>()
        .init_asset_loader::<interfaces::InterfaceLoader>()
        .init_resource::<inspection::InspectionState>()
        .init_resource::<human::HumanState>()
        .init_asset::<lab::LabData>()
        .init_asset_loader::<lab::LabLoader>()
        .init_asset::<reload::FixtureData>()
        .init_asset_loader::<reload::FixtureLoader>()
        .insert_resource(Time::<Fixed>::from_hz(60.0))
        .add_systems(Startup, (setup,lab::setup,inspection::setup,interfaces::setup,human::setup,lua_fixture::setup))
        .add_systems(FixedUpdate, count_ticks)
        .add_systems(Update, (verify_import, reload::drive_reload, lab::verify, interfaces::verify, human::verify, inspection::drive, interfaces::draw, lua_fixture::drive, finish_smoke).chain())
        .run();
}

fn setup(
    mut commands: Commands,
    asset_server: Res<AssetServer>,
    mut meshes: ResMut<Assets<Mesh>>,
    mut materials: ResMut<Assets<StandardMaterial>>,
) {
    commands.spawn((
        Camera3d::default(),
        Tonemapping::ReinhardLuminance,
        inspection::InspectionCamera,
        Transform::from_xyz(-2.5, 4.5, 9.0).looking_at(Vec3::ZERO, Vec3::Y),
    ));
    commands.spawn((
        Mesh3d(meshes.add(Cuboid::new(1.0, 1.0, 1.0))),
        MeshMaterial3d(materials.add(Color::srgb(0.30, 0.55, 0.85))),
        Transform::from_xyz(0.0, 0.5, 0.0),
        reload::ReloadCube,
        inspection::SmokeDisplay,
    ));
    commands.spawn((
        inspection::SmokeDisplay,
        Mesh3d(meshes.add(Plane3d::default().mesh().size(8.0, 8.0))),
        MeshMaterial3d(materials.add(Color::srgb(0.65, 0.65, 0.65))),
    ));
    commands.spawn((PointLight::default(), Transform::from_xyz(4.0, 8.0, 4.0)));
    // v0.19.1 GltfConvertCoordinates defaults to false/false; rotate once here.
    commands.spawn((
        inspection::SmokeDisplay,
        Visibility::Inherited,
        WorldAssetRoot(asset_server.load(GltfAssetLabel::Scene(0).from_asset("directional.glb"))),
        Transform::from_xyz(2.0, 0.0, 0.0).with_rotation(Quat::from_rotation_y(std::f32::consts::PI)),
    ));
    info!("OCP_LUT_FREE_CAMERA tonemapping=ReinhardLuminance");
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

fn verify_import(
    nodes: Query<(&Name, &GlobalTransform)>,
    mut verified: ResMut<ImportVerified>,
) {
    if verified.0 { return; }
    let mut front = None;
    let mut right = None;
    let mut body = None;
    for (name, transform) in &nodes {
        match name.as_str() {
            "front-plus-z" => front = Some(transform.translation()),
            "right-minus-x" => right = Some(transform.translation()),
            "body" => body = Some(transform.translation()),
            _ => {}
        }
    }
    if let (Some(f), Some(r), Some(b)) = (front, right, body) {
        if f.distance(Vec3::new(2.0, 0.25, -0.6)) < 1e-4
            && r.distance(Vec3::new(2.65, 0.25, 0.0)) < 1e-4
            && b.distance(Vec3::new(2.0, 0.0, 0.0)) < 1e-4 {
            verified.0 = true;
            info!("OCP_GLB_DIRECTION_VERIFIED");
        }
    }
}

fn finish_smoke(
    ticks: Res<SmokeTicks>,
    auto_exit: Res<AutoExit>,
    verified: Res<ImportVerified>,
    reload: Res<reload::ReloadState>,
    lab: Res<lab::LabState>,
    inspection: Res<inspection::InspectionState>,
    interfaces: Res<interfaces::InterfaceState>,
    lua: Res<lua_fixture::LuaState>,
    mut exit: MessageWriter<AppExit>,
) {
    if auto_exit.0 && ticks.0 == 120 && verified.0 && reload.complete() && lab.complete() && interfaces.ready && inspection.complete() && lua.complete() {
        info!("OCP_SMOKE_CONTROLLED_EXIT");
        exit.write(AppExit::Success);
    }
}
