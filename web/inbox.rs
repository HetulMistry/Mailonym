#![no_std]

// Return all matching views. A starred letter can also be sent or archived.
#[unsafe(no_mangle)]
pub extern "C" fn folders(archived: bool, sent: bool, starred: bool) -> u32 {
    u32::from(!archived && !sent)
        | (u32::from(starred) << 1)
        | (u32::from(sent) << 2)
        | (u32::from(archived) << 3)
}

#[panic_handler]
fn panic(_: &core::panic::PanicInfo) -> ! {
    core::arch::wasm32::unreachable()
}
