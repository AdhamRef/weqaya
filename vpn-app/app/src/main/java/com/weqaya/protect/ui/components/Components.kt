package com.weqaya.protect.ui.components

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.foundation.LocalIndication
import androidx.compose.foundation.background
import com.weqaya.protect.ui.theme.Brand200
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.automirrored.rounded.KeyboardArrowRight
import androidx.compose.material.icons.rounded.Check
import androidx.compose.material.icons.rounded.Visibility
import androidx.compose.material.icons.rounded.VisibilityOff
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.composed
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawWithCache
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.weqaya.protect.R
import com.weqaya.protect.ui.theme.Alert50
import com.weqaya.protect.ui.theme.Alert700
import com.weqaya.protect.ui.theme.Brand50
import com.weqaya.protect.ui.theme.Brand500
import com.weqaya.protect.ui.theme.Brand700
import com.weqaya.protect.ui.theme.Brand800
import com.weqaya.protect.ui.theme.Brand900
import com.weqaya.protect.ui.theme.Gold50
import com.weqaya.protect.ui.theme.Gold800
import com.weqaya.protect.ui.theme.Ink200
import com.weqaya.protect.ui.theme.Ink300
import com.weqaya.protect.ui.theme.Ink500
import com.weqaya.protect.ui.theme.Ink600
import com.weqaya.protect.ui.theme.Ink700
import com.weqaya.protect.ui.theme.Mint50
import com.weqaya.protect.ui.theme.Mint600
import com.weqaya.protect.ui.theme.Mint700
import com.weqaya.protect.ui.theme.Surface
import com.weqaya.protect.ui.theme.Teal600
import com.weqaya.protect.ui.theme.Teal700
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.sin

/* ── Shape scale: one radius per role, nothing in between. ─────────── */

val CardShape = RoundedCornerShape(24.dp)
val ControlShape = RoundedCornerShape(18.dp)
val TileShape = RoundedCornerShape(14.dp)
val PillShape = RoundedCornerShape(999.dp)

/** The page's side margin, everywhere. */
val Gutter = 20.dp

/* ── Surfaces and texture ──────────────────────────────────────────── */

/** A soft navy-tinted lift. Cards float on the canvas instead of being outlined. */
fun Modifier.softShadow(shape: Shape, elevation: Dp = 10.dp): Modifier = shadow(
    elevation = elevation,
    shape = shape,
    ambientColor = Brand700.copy(alpha = 0.35f),
    spotColor = Brand700.copy(alpha = 0.35f),
)

/**
 * The eight-pointed star lattice of Cairo's woodwork and khayameya, as a barely
 * visible texture that fades downwards. It's what makes a navy panel feel like
 * it belongs here rather than to any app anywhere.
 */
fun Modifier.starPattern(color: Color, step: Dp = 76.dp): Modifier = drawWithCache {
    val s = step.toPx()
    val r = s * 0.36f
    val path = Path()
    var row = 0
    var cy = 0f
    while (cy <= size.height + s) {
        var cx = if (row % 2 == 0) 0f else s / 2
        while (cx <= size.width + s) {
            for (i in 0..16) {
                val radius = if (i % 2 == 0) r else r * 0.765f
                val a = (i * PI / 8).toFloat()
                val x = cx + radius * cos(a)
                val y = cy + radius * sin(a)
                if (i == 0) path.moveTo(x, y) else path.lineTo(x, y)
            }
            // The threads that tie each star to its neighbours.
            path.moveTo(cx + r, cy)
            path.lineTo(cx + s - r, cy)
            cx += s
        }
        cy += s / 2
        row++
    }
    val fade = Brush.verticalGradient(listOf(color, Color.Transparent), endY = size.height)
    onDrawBehind { drawPath(path, fade, style = Stroke(1.dp.toPx())) }
}

/** Clickable with a small, quick "give" — every tappable surface feels the same. */
fun Modifier.pressable(
    enabled: Boolean = true,
    role: Role = Role.Button,
    onClick: () -> Unit,
): Modifier = composed {
    val source = remember { MutableInteractionSource() }
    val pressed by source.collectIsPressedAsState()
    val scale by animateFloatAsState(if (pressed) 0.975f else 1f, label = "press")
    this
        .graphicsLayer { scaleX = scale; scaleY = scale }
        .clickable(source, LocalIndication.current, enabled = enabled, role = role, onClick = onClick)
}

@Composable
fun WeqayaCard(
    modifier: Modifier = Modifier,
    padding: Dp = 20.dp,
    onClick: (() -> Unit)? = null,
    content: @Composable ColumnScope.() -> Unit,
) {
    Column(
        modifier
            .fillMaxWidth()
            .then(if (onClick != null) Modifier.pressable(onClick = onClick) else Modifier)
            .softShadow(CardShape)
            .clip(CardShape)
            .background(Surface)
            .padding(padding),
        content = content,
    )
}

/* ── Buttons ───────────────────────────────────────────────────────── */

enum class ButtonTone { Primary, OnDark, Danger }

/** The primary action. One per screen, and never next to another. */
@Composable
fun GradientButton(
    text: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    loading: Boolean = false,
    tone: ButtonTone = ButtonTone.Primary,
    icon: ImageVector? = null,
) {
    val fill = when {
        !enabled && !loading -> Brush.verticalGradient(listOf(Ink200, Ink200))
        tone == ButtonTone.OnDark -> Brush.verticalGradient(listOf(Color(0xFF9BE5D2), Color(0xFF6CCBB4)))
        tone == ButtonTone.Danger -> Brush.verticalGradient(listOf(Alert700, Alert700))
        else -> Brush.verticalGradient(listOf(Color(0xFF38608E), Brand500))
    }
    val ink = when {
        !enabled && !loading -> Ink600
        tone == ButtonTone.OnDark -> Brand900
        else -> Color.White
    }
    Row(
        modifier
            .fillMaxWidth()
            .pressable(enabled = enabled && !loading, onClick = onClick)
            .then(if (enabled) Modifier.softShadow(ControlShape, 8.dp) else Modifier)
            .clip(ControlShape)
            .background(fill)
            // Grows with the user's font size instead of clipping it.
            .heightIn(min = 58.dp)
            .padding(horizontal = 20.dp, vertical = 12.dp),
        horizontalArrangement = Arrangement.Center,
        verticalAlignment = Alignment.CenterVertically,
    ) {
        if (loading) {
            LoadingDots(color = ink)
        } else {
            if (icon != null) {
                Icon(icon, contentDescription = null, tint = ink, modifier = Modifier.size(22.dp))
                Spacer(Modifier.width(10.dp))
            }
            Text(text, style = MaterialTheme.typography.labelLarge, color = ink, textAlign = TextAlign.Center)
        }
    }
}

/** The alternative to the primary action: present, but visibly second. */
@Composable
fun SecondaryButton(
    text: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    icon: ImageVector? = null,
    onDark: Boolean = false,
) {
    val ink = if (onDark) Color.White else Brand500
    Row(
        modifier
            .fillMaxWidth()
            .pressable(enabled = enabled, onClick = onClick)
            .clip(ControlShape)
            .background(if (onDark) Color.White.copy(alpha = 0.12f) else Surface)
            .border(1.5.dp, if (onDark) Color.Transparent else Brand200, ControlShape)
            .heightIn(min = 54.dp)
            .padding(horizontal = 18.dp, vertical = 10.dp),
        horizontalArrangement = Arrangement.Center,
        verticalAlignment = Alignment.CenterVertically,
    ) {
        if (icon != null) {
            Icon(icon, contentDescription = null, tint = ink, modifier = Modifier.size(20.dp))
            Spacer(Modifier.width(8.dp))
        }
        Text(text, style = MaterialTheme.typography.labelLarge, color = ink, textAlign = TextAlign.Center)
    }
}

/** Text-only action, with a full-size tap target. */
@Composable
fun QuietButton(
    text: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    color: Color = Brand500,
) {
    Box(
        modifier
            .clip(TileShape)
            .clickable(enabled = enabled, role = Role.Button, onClick = onClick)
            .heightIn(min = 48.dp)
            .padding(horizontal = 14.dp),
        contentAlignment = Alignment.Center,
    ) {
        Text(text, style = MaterialTheme.typography.titleMedium, color = color, textAlign = TextAlign.Center)
    }
}

/* ── Screen furniture ──────────────────────────────────────────────── */

/** Large title for a tab; with [onBack], a pushed screen's title bar. */
@Composable
fun ScreenHeader(title: String, onBack: (() -> Unit)? = null, subtitle: String? = null) {
    Row(
        Modifier
            .fillMaxWidth()
            .statusBarsPadding()
            .padding(start = if (onBack != null) 12.dp else Gutter, end = Gutter, top = 14.dp, bottom = 12.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        if (onBack != null) {
            BackButton(onBack)
            Spacer(Modifier.width(6.dp))
        }
        Column(Modifier.weight(1f)) {
            Text(
                title,
                style = if (onBack != null) MaterialTheme.typography.headlineSmall else MaterialTheme.typography.headlineMedium,
                color = Brand800,
                modifier = Modifier.semantics { heading() },
            )
            if (subtitle != null) Text(subtitle, style = MaterialTheme.typography.bodyMedium, color = Ink600)
        }
    }
}

@Composable
fun BackButton(onBack: () -> Unit, tint: Color = Brand800) {
    IconButton(onClick = onBack) {
        // AutoMirrored: in RTL the back arrow must point right.
        Icon(
            Icons.AutoMirrored.Rounded.ArrowBack,
            contentDescription = stringResource(R.string.action_back),
            tint = tint,
        )
    }
}

@Composable
fun SectionTitle(text: String, modifier: Modifier = Modifier, desc: String? = null) {
    Column(modifier.fillMaxWidth().padding(start = 4.dp, end = 4.dp, bottom = 10.dp)) {
        Text(
            text,
            style = MaterialTheme.typography.titleLarge,
            color = Brand800,
            modifier = Modifier.semantics { heading() },
        )
        if (desc != null) Text(desc, style = MaterialTheme.typography.bodyMedium, color = Ink600)
    }
}

/** A tinted icon plate — the one way icons are presented in lists and cards. */
@Composable
fun IconTile(
    icon: ImageVector,
    modifier: Modifier = Modifier,
    tint: Color = Brand500,
    background: Color = Brand50,
    size: Dp = 44.dp,
) {
    Box(
        modifier.size(size).clip(TileShape).background(background),
        contentAlignment = Alignment.Center,
    ) {
        Icon(icon, contentDescription = null, tint = tint, modifier = Modifier.size(size * 0.52f))
    }
}

/** One row of a grouped list: icon, title, optional line under it, chevron. */
@Composable
fun ListRow(
    icon: ImageVector,
    title: String,
    onClick: (() -> Unit)?,
    modifier: Modifier = Modifier,
    subtitle: String? = null,
    danger: Boolean = false,
    trailing: (@Composable () -> Unit)? = null,
) {
    Row(
        modifier
            .fillMaxWidth()
            .then(if (onClick != null) Modifier.clickable(role = Role.Button, onClick = onClick) else Modifier)
            .heightIn(min = 68.dp)
            .padding(horizontal = 16.dp, vertical = 12.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        IconTile(
            icon,
            tint = if (danger) Alert700 else Brand500,
            background = if (danger) Alert50 else Brand50,
        )
        Spacer(Modifier.width(14.dp))
        Column(Modifier.weight(1f)) {
            Text(title, style = MaterialTheme.typography.titleMedium, color = if (danger) Alert700 else Brand800)
            if (subtitle != null) Text(subtitle, style = MaterialTheme.typography.bodySmall, color = Ink600)
        }
        Spacer(Modifier.width(8.dp))
        if (trailing != null) {
            trailing()
        } else if (onClick != null) {
            Icon(Icons.AutoMirrored.Rounded.KeyboardArrowRight, contentDescription = null, tint = Ink500)
        }
    }
}

enum class NoticeTone { Good, Info, Next, Bad }

/** A tinted callout: something to know, or something wrong and how to fix it. */
@Composable
fun Notice(
    text: String,
    icon: ImageVector,
    modifier: Modifier = Modifier,
    tone: NoticeTone = NoticeTone.Info,
    title: String? = null,
    content: (@Composable ColumnScope.() -> Unit)? = null,
) {
    val (bg, fg) = when (tone) {
        NoticeTone.Good -> Mint50 to Mint700
        NoticeTone.Info -> Brand50 to Brand700
        NoticeTone.Next -> Gold50 to Gold800
        NoticeTone.Bad -> Alert50 to Alert700
    }
    Column(modifier.fillMaxWidth().clip(ControlShape).background(bg).padding(16.dp)) {
        Row(verticalAlignment = Alignment.Top) {
            Icon(icon, contentDescription = null, tint = fg, modifier = Modifier.padding(top = 2.dp).size(22.dp))
            Spacer(Modifier.width(12.dp))
            Column(Modifier.weight(1f)) {
                if (title != null) {
                    Text(title, style = MaterialTheme.typography.titleMedium, color = fg)
                    Spacer(Modifier.height(2.dp))
                }
                Text(text, style = MaterialTheme.typography.bodyMedium, color = if (title != null) Ink700 else fg)
            }
        }
        if (content != null) {
            Spacer(Modifier.height(14.dp))
            content()
        }
    }
}

@Composable
fun StatusPill(text: String, icon: ImageVector? = null, fg: Color = Mint700, bg: Color = Mint50) {
    Row(
        Modifier.clip(PillShape).background(bg).padding(horizontal = 12.dp, vertical = 5.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        if (icon != null) {
            Icon(icon, contentDescription = null, tint = fg, modifier = Modifier.size(15.dp))
            Spacer(Modifier.width(6.dp))
        }
        Text(text, style = MaterialTheme.typography.labelMedium, color = fg)
    }
}

/** "الخطوة ٢ من ٥" as segments: how far, and how little is left. */
@Composable
fun SegmentedProgress(current: Int, total: Int, modifier: Modifier = Modifier) {
    Row(modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(5.dp)) {
        repeat(total) { i ->
            Box(
                Modifier.weight(1f).height(6.dp).clip(CircleShape)
                    .background(if (i <= current) Teal600 else Ink200),
            )
        }
    }
}

/** Numbered marker that turns into a tick once done. */
@Composable
fun StepMarker(number: Int, done: Boolean, current: Boolean = false, size: Dp = 30.dp) {
    Box(
        Modifier.size(size).clip(CircleShape).background(
            when {
                done -> Mint600
                current -> Brand500
                else -> Ink200
            },
        ),
        contentAlignment = Alignment.Center,
    ) {
        if (done) {
            Icon(Icons.Rounded.Check, contentDescription = null, tint = Color.White, modifier = Modifier.size(size * 0.6f))
        } else {
            Text(
                number.arabic(),
                style = MaterialTheme.typography.labelMedium,
                color = if (current) Color.White else Ink600,
            )
        }
    }
}

/* ── Bottom sheet: every question the app asks ─────────────────────── */

/**
 * The app's only dialog. A sheet sits under the thumb, has room for real buttons
 * and for text at a readable size — a pop-up with two tiny links has neither.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AppSheet(onDismiss: () -> Unit, content: @Composable ColumnScope.() -> Unit) {
    ModalBottomSheet(
        onDismissRequest = onDismiss,
        sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true),
        containerColor = Surface,
        shape = RoundedCornerShape(topStart = 32.dp, topEnd = 32.dp),
    ) {
        SheetBody(content)
    }
}

@Composable
fun SheetBody(content: @Composable ColumnScope.() -> Unit) {
    Column(
        Modifier
            .fillMaxWidth()
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 24.dp)
            .padding(bottom = 24.dp),
        content = content,
    )
}

@Composable
fun SheetTitle(title: String, body: String? = null) {
    Text(
        title,
        style = MaterialTheme.typography.headlineSmall,
        color = Brand800,
        modifier = Modifier.semantics { heading() },
    )
    if (body != null) {
        Spacer(Modifier.height(6.dp))
        Text(body, style = MaterialTheme.typography.bodyLarge, color = Ink600)
    }
    Spacer(Modifier.height(20.dp))
}

/** A yes/no question as a sheet. The safe answer is always spelled out. */
@Composable
fun ConfirmContent(
    title: String,
    body: String,
    confirm: String,
    cancel: String,
    onConfirm: () -> Unit,
    onCancel: () -> Unit,
    danger: Boolean = false,
    busy: Boolean = false,
) {
    SheetTitle(title, body)
    GradientButton(
        confirm,
        onConfirm,
        tone = if (danger) ButtonTone.Danger else ButtonTone.Primary,
        loading = busy,
    )
    Spacer(Modifier.height(10.dp))
    SecondaryButton(cancel, onCancel)
}

/* ── Inputs ────────────────────────────────────────────────────────── */

@Composable
fun fieldColors() = OutlinedTextFieldDefaults.colors(
    focusedContainerColor = Surface,
    unfocusedContainerColor = Surface,
    disabledContainerColor = Surface,
    errorContainerColor = Surface,
    focusedBorderColor = Teal600,
    unfocusedBorderColor = Ink300,
    focusedLabelColor = Teal700,
    unfocusedLabelColor = Ink600,
    cursorColor = Teal600,
)

@Composable
fun switchColors() = SwitchDefaults.colors(
    checkedThumbColor = Color.White,
    checkedTrackColor = Teal600,
    uncheckedThumbColor = Color.White,
    uncheckedTrackColor = Ink300,
    uncheckedBorderColor = Ink300,
    disabledCheckedTrackColor = Mint600,
    disabledCheckedThumbColor = Color.White,
)

/**
 * A reveal toggle matters more than usual here: the audience types on an
 * Arabic keyboard on a small screen, and a silent typo reads as "wrong password".
 */
@Composable
fun PasswordField(
    value: String,
    onValueChange: (String) -> Unit,
    visible: Boolean,
    onToggleVisible: () -> Unit,
    enabled: Boolean,
    onDone: () -> Unit,
    modifier: Modifier = Modifier,
    isError: Boolean = false,
    hint: String? = null,
    label: Int = R.string.login_password_label,
) {
    OutlinedTextField(
        value = value,
        onValueChange = onValueChange,
        label = { Text(stringResource(label)) },
        singleLine = true,
        enabled = enabled,
        isError = isError,
        supportingText = hint?.let { { Text(it, style = MaterialTheme.typography.bodySmall) } },
        visualTransformation = if (visible) VisualTransformation.None else PasswordVisualTransformation(),
        trailingIcon = {
            IconButton(onClick = onToggleVisible) {
                Icon(
                    if (visible) Icons.Rounded.VisibilityOff else Icons.Rounded.Visibility,
                    contentDescription = stringResource(
                        if (visible) R.string.login_hide_password else R.string.login_show_password,
                    ),
                    tint = Ink600,
                )
            }
        },
        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password, imeAction = ImeAction.Done),
        keyboardActions = KeyboardActions(onDone = { onDone() }),
        shape = ControlShape,
        colors = fieldColors(),
        modifier = modifier.fillMaxWidth(),
    )
}

/* ── Trust ─────────────────────────────────────────────────────────── */

/**
 * The privacy facts, shown before the system's VPN dialog.
 *
 * This is not decoration and shouldn't be trimmed for space. The app asks a
 * non-technical parent to approve a dialog that says, in effect, "this app can
 * monitor your traffic". Each line must stay true: they match the privacy policy,
 * including the one that says what *is* recorded.
 */
@Composable
fun TrustLines(modifier: Modifier = Modifier, disclosureFirst: Boolean = false) {
    Column(modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        val lines = listOf(R.string.trust_no_servers, R.string.trust_names_only, R.string.trust_no_selling)
        // Where only one line fits on screen, it's the one that says what's recorded.
        (if (disclosureFirst) lines.sortedByDescending { it == R.string.trust_names_only } else lines).forEach { line ->
            Row(verticalAlignment = Alignment.Top) {
                Box(
                    Modifier.padding(top = 2.dp).size(22.dp).clip(CircleShape).background(Mint50),
                    contentAlignment = Alignment.Center,
                ) {
                    Icon(Icons.Rounded.Check, contentDescription = null, tint = Mint600, modifier = Modifier.size(15.dp))
                }
                Spacer(Modifier.width(12.dp))
                Text(stringResource(line), style = MaterialTheme.typography.bodyMedium, color = Ink700)
            }
        }
    }
}

@Composable
fun TrustCard(modifier: Modifier = Modifier) {
    WeqayaCard(modifier) {
        Text(stringResource(R.string.trust_title), style = MaterialTheme.typography.titleLarge, color = Brand800)
        Spacer(Modifier.height(14.dp))
        TrustLines()
    }
}

@Composable
fun LoadingDots(modifier: Modifier = Modifier, color: Color = MaterialTheme.colorScheme.primary) {
    CircularProgressIndicator(modifier = modifier.size(22.dp), color = color, strokeWidth = 2.5.dp)
}

/** Full-area message with the mascot: loading, empty, or failed. */
@Composable
fun MascotMessage(
    mood: Mood,
    text: String,
    modifier: Modifier = Modifier,
    action: String? = null,
    onAction: () -> Unit = {},
) {
    Column(
        modifier.fillMaxWidth().padding(32.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center,
    ) {
        Mascot(mood, Modifier.height(110.dp))
        Spacer(Modifier.height(20.dp))
        Text(text, style = MaterialTheme.typography.titleMedium, color = Ink700, textAlign = TextAlign.Center)
        if (action != null) {
            Spacer(Modifier.height(20.dp))
            SecondaryButton(action, onAction, Modifier.width(220.dp))
        }
    }
}

/** Digits the way the rest of the interface writes them: ٣, not 3. */
fun Int.arabic(): String = toString().map { if (it in '0'..'9') '٠' + (it - '0') else it }.joinToString("")
