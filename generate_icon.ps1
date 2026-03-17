Add-Type -AssemblyName System.Drawing

function Create-FynIcon($path) {
    # Create a 256x256 Bitmap
    $bmp = New-Object System.Drawing.Bitmap(256, 256)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    
    # Smooth rendering
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    
    # Blue background (#3b82f6)
    $rect = New-Object System.Drawing.Rectangle(10, 10, 236, 236)
    $brush = New-Object System.Drawing.SolidBrush([System.Drawing.ColorTranslator]::FromHtml('#3b82f6'))
    $g.FillEllipse($brush, $rect)
    
    # White "F" for Fyn
    $font = New-Object System.Drawing.Font("Arial", 120, [System.Drawing.FontStyle]::Bold)
    $brushText = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::White)
    $fmt = New-Object System.Drawing.StringFormat
    $fmt.Alignment = [System.Drawing.StringAlignment]::Center
    $fmt.LineAlignment = [System.Drawing.StringAlignment]::Center
    
    $textRect = New-Object System.Drawing.RectangleF(0, 0, 256, 256)
    $g.DrawString("F", $font, $brushText, $textRect, $fmt)
    
    # Convert to Icon
    $icon = [System.Drawing.Icon]::FromHandle($bmp.GetHicon())
    
    # Save Icon
    $fs = New-Object System.IO.FileStream($path, [System.IO.FileMode]::Create)
    $icon.Save($fs)
    $fs.Close()
    
    $g.Dispose()
    $bmp.Dispose()
}

Create-FynIcon("c:\Users\Giova\Downloads\Antigravity\Proyectos Geo\Flyn\app_icon.ico")
