param(
    [Parameter(Mandatory)][string]$Source,
    [string]$Project = (Split-Path -Parent $PSScriptRoot),
    [switch]$RefreshContactSlides
)

$ErrorActionPreference = 'Stop'
$contact = '^[\s\p{P}]*(?:[\w.+-]+@[\w.-]+\.[a-z]{2,}|(?:\+84|0)[\s.()-]*\d(?:[\s.()-]*\d){8,9})[\s\p{P}]*$'

function Remove-ContactLine($shapes) {
    foreach ($shape in $shapes) {
        if ($shape.Type -eq 6) { Remove-ContactLine $shape.GroupItems }
        if (-not $shape.HasTextFrame -or -not $shape.TextFrame.HasText) { continue }
        $text = $shape.TextFrame.TextRange
        for ($p = $text.Paragraphs().Count; $p -ge 1; $p--) {
            $line = $text.Paragraphs($p, 1)
            if ($line.Text.Trim() -match $contact) { $line.Text = [string][char]0x200B }
        }
    }
}

$app = New-Object -ComObject PowerPoint.Application
try {
    $groups = @{ 'LÝ THUYẾT' = 'lt'; 'THỰC HÀNH' = 'th' }
    foreach ($group in ($groups.Keys | Sort-Object)) {
        foreach ($file in (Get-ChildItem -LiteralPath (Join-Path $Source $group) -Filter '*.pptx' -File | Sort-Object Name)) {
            $index = [regex]::Match($file.BaseName, '\d+').Value
            if (-not $index) { throw "Cannot identify deck $($file.Name)" }
            $slug = "$($groups[$group])$index"
            $folder = Join-Path $Project "public/slides/$slug"
            New-Item -ItemType Directory -Path $folder -Force | Out-Null
            $deck = $app.Presentations.Open($file.FullName, -1, 0, 0)
            try {
                $width = 1440
                $height = [int]($width * $deck.PageSetup.SlideHeight / $deck.PageSetup.SlideWidth)
                foreach ($i in 1..$deck.Slides.Count) {
                    $output = Join-Path $folder "$i.jpg"
                    $hasContact = ($slug.StartsWith('lt') -and $i -eq 1) -or
                        ($slug -eq 'th2' -and $i -eq 23) -or ($slug -eq 'th4' -and $i -eq 28)
                    if (-not (Test-Path -LiteralPath $output) -or ($RefreshContactSlides -and $hasContact)) {
                        $slide = $deck.Slides.Item($i)
                        try {
                            if ($hasContact) { Remove-ContactLine $slide.Shapes }
                            $slide.Export($output, 'JPG', $width, $height)
                        }
                        finally { [void][Runtime.InteropServices.Marshal]::ReleaseComObject($slide) }
                    }
                }
                Write-Output "$slug $($deck.Slides.Count) slides"
            } finally {
                $deck.Saved = -1
                $deck.Close()
                [void][Runtime.InteropServices.Marshal]::ReleaseComObject($deck)
            }
        }
    }
} finally {
    [void][Runtime.InteropServices.Marshal]::ReleaseComObject($app)
}
