// Sub-byte tag survives the Luau float bridge. Stock renderers see near-grey.
static bool thermal_line(ImDrawList* dl, float x1,float y1,float x2,float y2,
                         float r,float g,float b,float a,float thickness)
{
    const bool taper=std::abs(b-r-0.00008f)<3e-7f;
    if (!(std::abs(g-r-0.00002f)<3e-7f && (taper || std::abs(b-r-0.00004f)<3e-7f) &&
          thickness>0 && thickness<=512 && r>=0 && r<=1 && a>=0 && a<=1)) return false;
    const float dx=x2-x1, dy=y2-y1, len=std::sqrt(dx*dx+dy*dy);
    const float radius=thickness*0.5f;
    const float h=len*0.5f/radius-0.58f;
    if (!(h<255.99f)) return false;
    const int code=static_cast<int>((h>0?h:0)*256.0f+0.5f);
    const float ux=len>0?dx/len:1, uy=len>0?dy/len:0;
    const float side=1.7f*radius, end=side+radius*static_cast<float>(code)/256.0f;
    auto vertex=[&](float s,float t) {
        return ImVec2(x1+dx*0.5f+s*end*ux-t*side*uy,y1+dy*0.5f+s*end*uy+t*side*ux);
    };
    const ImU32 color=ImGui::ColorConvertFloat4ToU32(ImVec4(r,(code&255)/255.0f,(code>>8)/255.0f,a));
    const float center=taper?-132.0f:-128.0f;
    dl->PrimReserve(6,4);
    dl->PrimQuadUV(vertex(-1,-1),vertex(1,-1),vertex(1,1),vertex(-1,1),
        ImVec2(center-1,-1.7f),ImVec2(center+1,-1.7f),ImVec2(center+1,1.7f),ImVec2(center-1,1.7f),color);
    return true;
}
