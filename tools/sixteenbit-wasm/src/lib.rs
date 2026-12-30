use sixteenbit_encoding::{
    encodings::{indexed_to_rle, rle_on_indexed, OneByteRle},
    types::{ColorIndex, IndexedImage},
};

const SIZE: usize = 16;
const PIXELS: usize = SIZE * SIZE;

// Fixed static scratch buffers so JS needs no allocator calls.
static mut IN_PIXELS: [u8; PIXELS] = [0; PIXELS];
static mut OUT_RLE: [u8; 512] = [0; 512];
static mut IN_RLE: [u8; 512] = [0; 512];
static mut OUT_PIXELS: [u8; PIXELS] = [0; PIXELS];

#[no_mangle]
pub extern "C" fn in_pixels_ptr() -> *mut u8 {
    core::ptr::addr_of_mut!(IN_PIXELS) as *mut u8
}

#[no_mangle]
pub extern "C" fn out_rle_ptr() -> *mut u8 {
    core::ptr::addr_of_mut!(OUT_RLE) as *mut u8
}

#[no_mangle]
pub extern "C" fn in_rle_ptr() -> *mut u8 {
    core::ptr::addr_of_mut!(IN_RLE) as *mut u8
}

#[no_mangle]
pub extern "C" fn out_pixels_ptr() -> *mut u8 {
    core::ptr::addr_of_mut!(OUT_PIXELS) as *mut u8
}

/// Decodes a Mirror-RLE v3 header byte into `(is_sym << 16) | (left_offset << 8) | enc_width`.
#[no_mangle]
pub extern "C" fn decode_header(header: u8) -> u32 {
    let (sym, left, enc_w) = OneByteRle::decode_header_v3(header);
    ((sym as u32) << 16) | ((left as u32) << 8) | (enc_w as u32)
}

/// Encodes the 256 color indices in `IN_PIXELS` (0..=7) with vertical `trim`
/// into `OUT_RLE`, returning the encoded byte length.
#[no_mangle]
pub extern "C" fn encode_rle(trim: u8) -> usize {
    let mut img = IndexedImage::<PIXELS, SIZE>::new();
    img.vertical_trim = trim.min(SIZE as u8);
    unsafe {
        let src = core::ptr::addr_of!(IN_PIXELS) as *const u8;
        for y in 0..SIZE {
            for x in 0..SIZE {
                let raw = *src.add(y * SIZE + x);
                img[(x, y)] = ColorIndex::from_u8(raw & 7).unwrap_or(ColorIndex::Empty);
            }
        }
        let rle = indexed_to_rle::<PIXELS, SIZE>(&img);
        let len = rle.bytes.len().min(512);
        let dst = core::ptr::addr_of_mut!(OUT_RLE) as *mut u8;
        core::ptr::copy_nonoverlapping(rle.bytes.as_ptr(), dst, len);
        len
    }
}

/// Decodes `len` bytes from `IN_RLE` with vertical `trim` into `OUT_PIXELS`.
/// Returns `0` on success, `-1` if `len` is 0 or exceeds buffer capacity.
#[no_mangle]
pub extern "C" fn decode_rle(len: usize, trim: u8) -> i32 {
    if len == 0 || len > 512 {
        return -1;
    }
    unsafe {
        let src = core::slice::from_raw_parts(core::ptr::addr_of!(IN_RLE) as *const u8, len);
        let Some(rle) = OneByteRle::new_with_bytes(src.to_vec()) else {
            return -1;
        };
        let mut img = IndexedImage::<PIXELS, SIZE>::new();
        rle_on_indexed(&mut img, &rle, trim.min(SIZE as u8), true);
        let dst = core::ptr::addr_of_mut!(OUT_PIXELS) as *mut u8;
        for y in 0..SIZE {
            for x in 0..SIZE {
                *dst.add(y * SIZE + x) = img[(x, y)] as u8;
            }
        }
    }
    0
}
