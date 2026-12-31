/**
 * Chuyển đổi số tiền thành chữ tiếng Việt chuẩn hóa đơn
 * Ví dụ: 1500000 -> "Một triệu năm trăm nghìn đồng chẵn."
 */

const DIGITS = ["không", "một", "hai", "ba", "bốn", "năm", "sáu", "bảy", "tám", "chín"];

function readThreeDigits(threeDigits: number, showZeroHundred: boolean): string {
  let hundred = Math.floor(threeDigits / 100);
  let ten = Math.floor((threeDigits % 100) / 10);
  let unit = threeDigits % 10;
  let result = "";

  if (hundred > 0 || showZeroHundred) {
    result += DIGITS[hundred] + " trăm ";
  }

  if (ten > 1) {
    result += DIGITS[ten] + " mươi ";
    if (unit === 1) {
      result += "mốt ";
    } else if (unit === 5) {
      result += "lăm ";
    } else if (unit > 0) {
      result += DIGITS[unit] + " ";
    }
  } else if (ten === 1) {
    result += "mười ";
    if (unit === 5) {
      result += "lăm ";
    } else if (unit > 0) {
      result += DIGITS[unit] + " ";
    }
  } else if (ten === 0 && unit > 0) {
    if (hundred > 0 || showZeroHundred) {
      result += "lẻ ";
    }
    result += DIGITS[unit] + " ";
  }

  return result.trim();
}

export function numberToVietnameseWords(amount: number): string {
  if (isNaN(amount) || amount === 0) {
    return "Không đồng chẵn.";
  }

  let num = Math.abs(Math.round(amount));
  const scales = ["", "nghìn", "triệu", "tỷ", "nghìn tỷ", "triệu tỷ"];
  let scaleIndex = 0;
  let words: string[] = [];

  while (num > 0) {
    let threeDigits = num % 1000;
    if (threeDigits > 0) {
      let readChunk = readThreeDigits(threeDigits, num >= 1000 && words.length > 0);
      let scale = scales[scaleIndex];
      let part = scale ? `${readChunk} ${scale}` : readChunk;
      words.unshift(part.trim());
    }
    num = Math.floor(num / 1000);
    scaleIndex++;
  }

  let fullStr = words.join(" ").trim();
  if (!fullStr) {
    return "Không đồng chẵn.";
  }

  // Viết hoa chữ cái đầu tiên
  fullStr = fullStr.charAt(0).toUpperCase() + fullStr.slice(1);
  return `${fullStr} đồng chẵn.`;
}
