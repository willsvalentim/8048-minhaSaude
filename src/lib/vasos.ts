/** Contorno do coração, em um quadro de 320 x 340. */
export const CONTORNO_CORACAO =
  'M160 290C60 220 25 168 25 112C25 66 58 35 98 35C126 35 149 50 160 76C171 50 194 35 222 35C262 35 295 66 295 112C295 168 260 220 160 290Z'

const NIVEIS = 7

/** Desenha os vasos dividindo cada galho em dois. O sorteio usa semente fixa: o desenho é sempre igual. */
function desenharVasos() {
  const caminhos: string[] = Array.from({ length: NIVEIS }, () => '')
  let semente = 11
  const sortear = () => {
    semente = (semente * 16807) % 2147483647
    return semente / 2147483647
  }

  function crescer(x: number, y: number, angulo: number, comprimento: number, nivel: number) {
    if (nivel === NIVEIS) return
    const curva = angulo + (sortear() - 0.5) * 0.6
    const meioX = x + Math.cos(curva) * comprimento * 0.5
    const meioY = y + Math.sin(curva) * comprimento * 0.5
    const fimX = x + Math.cos(angulo) * comprimento
    const fimY = y + Math.sin(angulo) * comprimento
    caminhos[nivel] += `M${x.toFixed(1)} ${y.toFixed(1)}Q${meioX.toFixed(1)} ${meioY.toFixed(1)} ${fimX.toFixed(1)} ${fimY.toFixed(1)}`
    const abertura = 0.3 + sortear() * 0.3
    crescer(fimX, fimY, angulo - abertura, comprimento * (0.72 + sortear() * 0.14), nivel + 1)
    crescer(fimX, fimY, angulo + abertura, comprimento * (0.72 + sortear() * 0.14), nivel + 1)
  }

  crescer(160, 78, Math.PI / 2, 60, 0)
  for (const lado of [-1, 1]) {
    // Ângulos medidos a partir da vertical, para os dois lados ficarem equilibrados.
    crescer(160, 92, Math.PI / 2 - lado * 1.75, 46, 1)
    crescer(160, 112, Math.PI / 2 - lado * 1.05, 50, 1)
  }
  return caminhos.map((d, nivel) => ({ d, largura: Math.round(90 * 0.68 ** nivel) / 10 }))
}

export const VASOS = desenharVasos()
