use super::texture_model::LayerData;

/// Compoe as camadas visiveis em uma unica imagem (alpha-over). `layers[0]`
/// e o topo, por isso percorre de tras para frente. Arredonda igual ao
/// `Uint8ClampedArray` do Editor, para o PNG sair com a cor vista na tela.
pub fn composite_pixels(width: u32, height: u32, layers: &[LayerData]) -> Vec<u8> {
    let mut out = vec![0u8; (width as usize) * (height as usize) * 4];

    for layer in layers.iter().rev() {
        if !layer.meta.visible || layer.meta.opacity == 0 {
            continue;
        }
        let factor = f64::from(layer.meta.opacity.min(100)) / 100.0;

        for (dst, src) in out.chunks_exact_mut(4).zip(layer.pixels.chunks_exact(4)) {
            let src_alpha = f64::from(src[3]) / 255.0 * factor;
            if src_alpha <= 0.0 {
                continue;
            }
            if src_alpha >= 1.0 {
                dst.copy_from_slice(src);
                continue;
            }
            let dst_alpha = f64::from(dst[3]) / 255.0 * (1.0 - src_alpha);
            let out_alpha = src_alpha + dst_alpha;
            for channel in 0..3 {
                let mixed = f64::from(src[channel]) * src_alpha + f64::from(dst[channel]) * dst_alpha;
                dst[channel] = (mixed / out_alpha).round() as u8;
            }
            dst[3] = (out_alpha * 255.0).round() as u8;
        }
    }
    out
}
